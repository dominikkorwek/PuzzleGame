import * as ImageManipulator from 'expo-image-manipulator';
import { Paths, Directory, File } from 'expo-file-system';

export interface GeneratedPiece {
  correctPosition: number;
  gridX: number;
  gridY: number;
  imageUri: string;
}

export async function generatePuzzlePieces(
  imageUri: string,
  gridSize: number
): Promise<GeneratedPiece[]> {
  const sourceImage = await ImageManipulator.manipulateAsync(
    imageUri,
    [],
    { format: ImageManipulator.SaveFormat.JPEG }
  );

  const size = Math.min(sourceImage.width, sourceImage.height);
  const offsetX = Math.floor((sourceImage.width - size) / 2);
  const offsetY = Math.floor((sourceImage.height - size) / 2);

  const croppedImage = await ImageManipulator.manipulateAsync(
    imageUri,
    [
      { crop: { originX: offsetX, originY: offsetY, width: size, height: size } },
      { resize: { width: 900, height: 900 } },
    ],
    { format: ImageManipulator.SaveFormat.JPEG }
  );

  const pieceSize = 900 / gridSize;
  const pieces: GeneratedPiece[] = [];
  let pieceId = 0;

  const piecesDir = new Directory(Paths.cache, 'puzzle_pieces');
  if (!piecesDir.exists) {
    piecesDir.create();
  }

  const timestamp = Date.now();

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const pieceImage = await ImageManipulator.manipulateAsync(
        croppedImage.uri,
        [
          {
            crop: {
              originX: col * pieceSize,
              originY: row * pieceSize,
              width: pieceSize,
              height: pieceSize,
            },
          },
        ],
        { format: ImageManipulator.SaveFormat.JPEG, compress: 0.8 }
      );

      const destFile = new File(piecesDir, `piece_${timestamp}_${pieceId}.jpg`);
      const sourceFile = new File(pieceImage.uri);
      sourceFile.move(destFile);

      pieces.push({
        correctPosition: pieceId,
        gridX: col,
        gridY: row,
        imageUri: destFile.uri,
      });

      pieceId++;
    }
  }

  return shuffleArray(pieces);
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function checkIfComplete(
  pieces: { correctPosition: number; currentPosition: number | null }[]
): boolean {
  return pieces.every((p) => p.currentPosition === p.correctPosition);
}
