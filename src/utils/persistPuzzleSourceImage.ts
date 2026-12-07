import { Directory, File, Paths } from 'expo-file-system';
import { downscaleImageUriIfLarge } from './imagePreprocess';
import { copyCacheFile, decodeFileUri } from './fileUri';

const MAX_EDGE = 2048;

/**
 * Kopiuje już znormalizowany kwadrat (z `normalizePuzzleSourceImage`) do `custom_photos` pod grę.
 * Wołający kasuje potem plik tymczasowy, więc to musi być prawdziwa kopia — inaczej gra traci zdjęcie.
 */
export async function copyNormalizedSourceForGame(normalizedUri: string): Promise<string> {
  const sourcesDir = new Directory(Paths.document, 'custom_photos');
  sourcesDir.create({ idempotent: true });
  const destFile = new File(sourcesDir, `source_${Date.now()}.jpg`);
  const copied = await copyCacheFile(normalizedUri, destFile.uri);
  if (!copied || !destFile.exists) {
    throw new Error('Nie udało się skopiować zdjęcia do galerii gry');
  }
  return decodeFileUri(destFile.uri);
}

/**
 * Zapisuje wybrane zdjęcie w katalogu dokumentów apki: `…/custom_photos/`.
 * Duże zdjęcia są zmniejszane od razu do pliku docelowego; małe kopiujemy z oryginału.
 */
export async function persistPuzzleSourceImage(pickerUri: string): Promise<string> {
  const sourcesDir = new Directory(Paths.document, 'custom_photos');
  sourcesDir.create({ idempotent: true });
  const destFile = new File(sourcesDir, `source_${Date.now()}.jpg`);

  const resultUri = await downscaleImageUriIfLarge(pickerUri, MAX_EDGE, destFile);
  if (resultUri === destFile.uri) {
    return decodeFileUri(resultUri);
  }

  // Zdjęcie nie wymagało zmniejszenia — kopiujemy oryginał; w razie błędu zostaje oryginalne URI.
  const copied = await copyCacheFile(pickerUri, destFile.uri);
  return copied ? decodeFileUri(destFile.uri) : pickerUri;
}
