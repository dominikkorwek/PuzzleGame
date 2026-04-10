import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { eq } from 'drizzle-orm';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { imageLibrary } from './schema';
import { db } from './connection';
import migrations from './migrations/migrations';
import { seed } from './seed';

const preparedPhotosCtx = require.context(
  '../../assets/prepared_photos',
  false,
  /\.(png|jpe?g)$/i,
);

export async function initializeDatabase() {
  await migrate(db, migrations);
  seed();
}

function basenameFromFileUri(uri: string): string {
  const raw = uri.split('/').pop()?.split('?')[0] ?? '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const DOWNLOAD_TIMEOUT_MS = 120_000;

/**
 * Zdjęcia z assets/prepared_photos — nie wywoływać przed pokazaniem UI (duże pliki = długi start).
 * Nie kasuje całego katalogu przy każdym starcie (to blokowało aplikację przy wielu dużych JPEG-ach).
 */
export async function syncBundledPreparedPhotos(): Promise<void> {
  const destDir = new Directory(Paths.document, 'prepared_photos');
  destDir.create({ idempotent: true });
  const thumbDir = new Directory(Paths.document, 'prepared_photos_thumbs');
  thumbDir.create({ idempotent: true });

  const keys = preparedPhotosCtx.keys();
  const allowedNames = new Set(keys.map((k) => k.replace(/^\.\//, '')));

  for (const key of keys) {
    try {
      const asset = Asset.fromModule(preparedPhotosCtx(key));
      await Promise.race([
        asset.downloadAsync(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('downloadAsync timeout')), DOWNLOAD_TIMEOUT_MS)
        ),
      ]);
      if (!asset.localUri) continue;

      const filename = key.replace(/^\.\//, '');
      const destFile = new File(destDir, filename);
      if (destFile.exists) {
        destFile.delete();
      }
      new File(asset.localUri).copy(destFile);

      db.insert(imageLibrary)
        .values({ imageUri: destFile.uri, dateAdded: 0, isBundled: 1 })
        .onConflictDoNothing()
        .run();

      const existing = db.select().from(imageLibrary)
        .where(eq(imageLibrary.imageUri, destFile.uri)).get();
      if (existing && !existing.thumbnailUri) {
        try {
          const thumb = await ImageManipulator.manipulateAsync(
            destFile.uri,
            [{ resize: { width: 300 } }],
            { format: ImageManipulator.SaveFormat.JPEG, compress: 0.7 }
          );
          const thumbFile = new File(thumbDir, filename);
          if (thumbFile.exists) thumbFile.delete();
          new File(thumb.uri).copy(thumbFile);
          db.update(imageLibrary)
            .set({ thumbnailUri: thumbFile.uri })
            .where(eq(imageLibrary.id, existing.id))
            .run();
        } catch (thumbErr) {
          console.warn('thumbnail generation failed:', filename, thumbErr);
        }
      }
    } catch (e) {
      console.warn('syncBundledPreparedPhotos:', key, e);
    }
  }

  const bundledRows = db.select().from(imageLibrary).where(eq(imageLibrary.isBundled, 1)).all();
  for (const row of bundledRows) {
    const name = basenameFromFileUri(row.imageUri);
    if (!allowedNames.has(name)) {
      try {
        const f = new File(row.imageUri);
        if (f.exists) f.delete();
      } catch {
        /* ignore */
      }
      if (row.thumbnailUri) {
        try { const f = new File(row.thumbnailUri); if (f.exists) f.delete(); } catch { /* ignore */ }
      }
      db.delete(imageLibrary).where(eq(imageLibrary.id, row.id)).run();
    }
  }

  try {
    for (const item of destDir.list()) {
      if (item instanceof File) {
        const n = basenameFromFileUri(item.uri);
        if (!allowedNames.has(n)) {
          item.delete();
        }
      }
    }
  } catch (e) {
    console.warn('syncBundledPreparedPhotos cleanup:', e);
  }

  try {
    for (const item of thumbDir.list()) {
      if (item instanceof File) {
        const n = basenameFromFileUri(item.uri);
        if (!allowedNames.has(n)) {
          item.delete();
        }
      }
    }
  } catch { /* ignore if dir doesn't exist yet */ }
}
