import { Directory, File, Paths } from 'expo-file-system';
import { downscaleImageUriIfLarge } from './imagePreprocess';

const MAX_EDGE = 2048;

/**
 * Kopiuje już znormalizowany kwadrat (z `normalizePuzzleSourceImage`) do `custom_photos` pod grę.
 */
export async function copyNormalizedSourceForGame(normalizedUri: string): Promise<string> {
  const sourcesDir = new Directory(Paths.document, 'custom_photos');
  sourcesDir.create({ idempotent: true });
  const destFile = new File(sourcesDir, `source_${Date.now()}.jpg`);
  if (destFile.exists) {
    destFile.delete();
  }
  new File(normalizedUri).copy(destFile);
  return destFile.uri;
}

/**
 * Kopiuje wybrane zdjęcie do katalogu dokumentów apki: `…/custom_photos/`.
 * Duże zdjęcia są najpierw zmniejszane (mniej RAM przy generowaniu kawałków).
 */
export async function persistPuzzleSourceImage(pickerUri: string): Promise<string> {
  const scaledUri = await downscaleImageUriIfLarge(pickerUri, MAX_EDGE);
  const scaledIsTemp = scaledUri !== pickerUri;

  const sourcesDir = new Directory(Paths.document, 'custom_photos');
  if (!sourcesDir.exists) {
    sourcesDir.create();
  }

  const destFile = new File(sourcesDir, `source_${Date.now()}.jpg`);
  new File(scaledUri).copy(destFile);

  if (scaledIsTemp) {
    try {
      const tmp = new File(scaledUri);
      if (tmp.exists) tmp.delete();
    } catch {
      /* ignore */
    }
  }

  return destFile.uri;
}
