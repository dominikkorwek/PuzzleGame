import * as ImageManipulator from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';
import { downscaleImageUriIfLarge } from './imagePreprocess';

/**
 * Docelowy bok kwadratu (jak max. plansza) — bez cropu, tylko resize całego zdjęcia na ten kwadrat.
 */
export const NORMALIZED_PUZZLE_SQUARE_PX = 900;

function deleteFileIfExists(uri: string): void {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    /* ignore */
  }
}

/**
 * Po wyborze zdjęcia: max 2048 na dłuższym boku, potem **przeskalowanie całego** obrazu do 900×900
 * (bez wycinania — cały kadr zostaje, proporcje mogą się lekko zmienić jak przy „dopasuj do pola”).
 */
export async function normalizePuzzleSourceImage(imageUri: string): Promise<string> {
  const workUri = await downscaleImageUriIfLarge(imageUri, 2048);
  const isWorkTemp = workUri !== imageUri;

  try {
    const out = await ImageManipulator.manipulateAsync(
      workUri,
      [
        {
          resize: {
            width: NORMALIZED_PUZZLE_SQUARE_PX,
            height: NORMALIZED_PUZZLE_SQUARE_PX,
          },
        },
      ],
      { format: ImageManipulator.SaveFormat.JPEG, compress: 0.9 }
    );

    const dir = new Directory(Paths.document, 'puzzle_square_sources');
    dir.create({ idempotent: true });
    const dest = new File(dir, `sq_${Date.now()}.jpg`);
    if (dest.exists) {
      dest.delete();
    }
    new File(out.uri).copy(dest);
    deleteFileIfExists(out.uri);

    return dest.uri;
  } finally {
    if (isWorkTemp) {
      deleteFileIfExists(workUri);
    }
  }
}
