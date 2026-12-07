import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { eq } from 'drizzle-orm';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import { Image, Platform } from 'react-native';
import { manipulateToFile } from '../utils/fileUri';
import { BUNDLED_PREPARED_PHOTO_MODULES } from '../constants/bundledPreparedPhotos';
import { imageLibrary } from './schema';
import { db } from './connection';
import migrations from './migrations/migrations';
import { seed } from './seed';

export async function initializeDatabase() {
  await migrate(db, migrations);
  seed();
}

/** Adres HTTP zasobu z serwera Metro (dev); null, gdy zasób jest lokalny (np. release). */
function resolveRemoteAssetUri(mod: number): string | null {
  const uri = Image.resolveAssetSource(mod)?.uri;
  return uri && /^https?:\/\//.test(uri) ? uri : null;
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
  // expo-asset może pamiętać `downloaded: true`, choć plik z cache już nie istnieje — sprawdzamy fizycznie
  let missingOnDisk = false;
  if (u.startsWith('file:') || u.startsWith('/')) {
    try {
      missingOnDisk = !new File(toPlainFilePath(u)).exists;
    } catch {
      missingOnDisk = true;
    }
  }
  if (!isDrawableStyleRef && !missingOnDisk) return;
  const mutable = asset as Asset & { downloaded: boolean; localUri: string | null };
  mutable.downloaded = false;
  mutable.localUri = null;
}

/**
 * URI z ImageManipulator/expo-asset są zakodowane (np. `%40anonymous%2F...`), a natywne
 * kopiowanie potrzebuje prawdziwej ścieżki na dysku — dekodujemy część po `file://`.
 */
function decodeFully(s: string): string {
  // URI bywa zakodowane wielokrotnie (np. %2540 = %40 = @), więc dekodujemy, aż przestanie się zmieniać
  let cur = s;
  for (let i = 0; i < 3; i++) {
    let next: string;
    try {
      next = decodeURIComponent(cur);
    } catch {
      break;
    }
    if (next === cur) break;
    cur = next;
  }
  return cur;
}

function toPlainFilePath(uri: string): string {
  const n = normalizeLocalFileUri(uri);
  if (!n.startsWith('file://')) return n;
  return `file://${decodeFully(n.slice('file://'.length))}`;
}

async function copyUriToFile(sourceUri: string, destFile: File): Promise<void> {
  const from = toPlainFilePath(sourceUri);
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
      const destFile = new File(destDir, filename);
      const destUri = normalizeLocalFileUri(destFile.uri);
      // Zdjęcie już na dysku (z poprzedniego startu) — nie pobieramy go ponownie.
      const alreadyOnDisk = destFile.exists && (destFile.info().size ?? 0) > 0;
      if (!alreadyOnDisk) {
        if (destFile.exists) {
          destFile.delete();
        }

        const remoteUri = resolveRemoteAssetUri(mod);
        if (remoteUri) {
          // dev (Metro): pobieramy zdjęcie wprost z serwera, omijając cache expo-asset
          await FileSystemLegacy.downloadAsync(remoteUri, destUri);
        } else {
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
          await copyUriToFile(asset.localUri, destFile);
        }
      }

      db.insert(imageLibrary)
        .values({ imageUri: destUri, dateAdded: 0, isBundled: 1 })
        .onConflictDoNothing()
        .run();

      const existing = db.select().from(imageLibrary)
        .where(eq(imageLibrary.imageUri, destUri)).get();
      if (existing && !existing.thumbnailUri) {
        try {
          const thumbFile = new File(thumbDir, filename);
          await manipulateToFile(destUri, [{ resize: { width: 300 } }], thumbFile, 0.7);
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
