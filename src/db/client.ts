import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { eq } from 'drizzle-orm';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import { Platform } from 'react-native';
import { BUNDLED_PREPARED_PHOTO_MODULES } from '../constants/bundledPreparedPhotos';
import { imageLibrary } from './schema';
import { db } from './connection';
import migrations from './migrations/migrations';
import { seed } from './seed';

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

function errStr(e: unknown): string {
  return e instanceof Error ? `${e.name}: ${e.message}` : String(e);
}

/**
 * Prawdziwy plik na dysku: `file://`, `content://` albo ścieżka POSIX od `/`.
 * NIE doklejaj `file://` do identyfikatorów drawable (np. `assets_…_prepared_1`) — to nie jest ścieżka.
 */
function normalizeLocalFileUri(uri: string): string {
  const u = uri.trim();
  if (!u) return u;
  if (u.startsWith('content://')) return u;
  if (u.startsWith('file://')) return u;
  if (u.startsWith('/')) return `file://${u}`;
  return u;
}

/**
 * expo-asset (Asset.js): na Androidzie dla obrazów z bundla ustawia `localUri` = pseudo-URI drawable
 * i `downloaded: true`, więc `downloadAsync()` od razu wraca — plik nigdy nie trafia do cache.
 * Reset pozwala wywołać natywny download do katalogu cache i dostać prawdziwy `localUri`.
 */
function coerceAndroidBundledImageToCacheFile(asset: Asset): void {
  if (Platform.OS !== 'android') return;
  const u = asset.localUri;
  if (!u) return;
  const isDrawableStyleRef = !u.includes('://') && !u.startsWith('/') && !u.startsWith('file:');
  if (!isDrawableStyleRef) return;
  const mutable = asset as Asset & { downloaded: boolean; localUri: string | null };
  mutable.downloaded = false;
  mutable.localUri = null;
}

async function copyUriToFile(sourceUri: string, destFile: File): Promise<void> {
  const from = normalizeLocalFileUri(sourceUri);
  const to = normalizeLocalFileUri(destFile.uri);
  await FileSystemLegacy.copyAsync({ from, to });
}

/**
 * Zdjęcia z assets/prepared_photos — nie wywoływać przed pokazaniem UI (duże pliki = długi start).
 * Nie kasuje całego katalogu przy każdym starcie (to blokowało aplikację przy wielu dużych JPEG-ach).
 */
export async function syncBundledPreparedPhotos(): Promise<void> {
  const entries = Object.entries(BUNDLED_PREPARED_PHOTO_MODULES);
  if (entries.length === 0) {
    const msg = 'pusty manifest — pomijam (bez czyszczenia biblioteki)';
    console.warn('syncBundledPreparedPhotos:', msg);
    return;
  }

  const destDir = new Directory(Paths.document, 'prepared_photos');
  destDir.create({ idempotent: true });
  const thumbDir = new Directory(Paths.document, 'prepared_photos_thumbs');
  thumbDir.create({ idempotent: true });

  const allowedNames = new Set(entries.map(([name]) => name));

  for (const [filename, mod] of entries) {
    try {
      const asset = Asset.fromModule(mod);
      coerceAndroidBundledImageToCacheFile(asset);
      await Promise.race([
        asset.downloadAsync(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('downloadAsync timeout')), DOWNLOAD_TIMEOUT_MS)
        ),
      ]);
      if (!asset.localUri) {
        console.warn('syncBundledPreparedPhotos: SKIP', filename, 'brak localUri po downloadAsync');
        continue;
      }

      const destFile = new File(destDir, filename);
      if (destFile.exists) {
        destFile.delete();
      }
      await copyUriToFile(asset.localUri, destFile);

      db.insert(imageLibrary)
        .values({ imageUri: destFile.uri, dateAdded: 0, isBundled: 1 })
        .onConflictDoNothing()
        .run();

      const existing = db.select().from(imageLibrary)
        .where(eq(imageLibrary.imageUri, destFile.uri)).get();
      if (existing && !existing.thumbnailUri) {
        try {
          const thumb = await ImageManipulator.manipulateAsync(
            normalizeLocalFileUri(destFile.uri),
            [{ resize: { width: 300 } }],
            { format: ImageManipulator.SaveFormat.JPEG, compress: 0.7 }
          );
          const thumbFile = new File(thumbDir, filename);
          if (thumbFile.exists) thumbFile.delete();
          await copyUriToFile(thumb.uri, thumbFile);
          db.update(imageLibrary)
            .set({ thumbnailUri: thumbFile.uri })
            .where(eq(imageLibrary.id, existing.id))
            .run();
        } catch (thumbErr) {
          console.warn('thumbnail generation failed:', filename, thumbErr, errStr(thumbErr));
        }
      }
    } catch (e) {
      console.warn('syncBundledPreparedPhotos:', filename, e);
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
