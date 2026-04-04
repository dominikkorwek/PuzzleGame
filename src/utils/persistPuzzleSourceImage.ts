import { Directory, File, Paths } from 'expo-file-system';
import { downscaleImageUriIfLarge } from './imagePreprocess';

const MAX_EDGE = 2048;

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
