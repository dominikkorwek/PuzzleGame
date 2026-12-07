import { Directory, File, Paths } from 'expo-file-system';
import { downscaleImageUriIfLarge } from './imagePreprocess';
import { decodeFileUri, manipulateToFile } from './fileUri';

/**
 * Docelowy bok kwadratu (jak max. plansza) — bez cropu, tylko resize całego zdjęcia na ten kwadrat.
 */
export const NORMALIZED_PUZZLE_SQUARE_PX = 900;

/**
 * Po wyborze zdjęcia: max 2048 na dłuższym boku, potem **przeskalowanie całego** obrazu do 900×900
 * (bez wycinania — cały kadr zostaje, proporcje mogą się lekko zmienić jak przy „dopasuj do pola”).
 * Wynik zapisywany bezpośrednio w `Paths.document` (nie w cache).
 */
export async function normalizePuzzleSourceImage(imageUri: string): Promise<string> {
  const workUri = await downscaleImageUriIfLarge(imageUri, 2048);
  const dir = new Directory(Paths.document, 'puzzle_square_sources');
  dir.create({ idempotent: true });
  const dest = new File(dir, `sq_${Date.now()}.jpg`);

  await manipulateToFile(
    workUri,
    [
      {
        resize: {
          width: NORMALIZED_PUZZLE_SQUARE_PX,
          height: NORMALIZED_PUZZLE_SQUARE_PX,
        },
      },
    ],
    dest,
    0.9
  );
  return decodeFileUri(dest.uri);
}
