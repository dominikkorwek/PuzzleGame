import * as ImageManipulator from 'expo-image-manipulator';
import { Paths, Directory, File } from 'expo-file-system';
import { getImageDimensions, downscaleImageUriIfLarge } from './imagePreprocess';

export interface GeneratedPiece {
  correctPosition: number;
  gridX: number;
  gridY: number;
  imageUri: string;
}

const MAX_SOURCE_EDGE = 2048;

function boardPixelsForGrid(gridSize: number): number {
  return gridSize >= 5 ? 720 : 900;
}

function deleteFileIfExists(uri: string): void {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    /* ignore */
  }
}

export async function generatePuzzlePieces(
  imageUri: string,
  gridSize: number
): Promise<GeneratedPiece[]> {
  const workUri = await downscaleImageUriIfLarge(imageUri, MAX_SOURCE_EDGE);
  const isWorkTemp = workUri !== imageUri;

  try {
    const boardPx = boardPixelsForGrid(gridSize);
    const { width, height } = await getImageDimensions(workUri);
    if (width <= 0 || height <= 0) {
      throw new Error('Nieprawidłowe wymiary obrazu');
    }

    const scaledBoard = await ImageManipulator.manipulateAsync(
      workUri,
      [{ resize: { width: boardPx, height: boardPx } }],
      { format: ImageManipulator.SaveFormat.JPEG, compress: 0.88 }
    );

    if (isWorkTemp) {
      deleteFileIfExists(workUri);
    }

    let sliceBoardUri = scaledBoard.uri;
    let boardLen = scaledBoard.width;
    if (scaledBoard.width !== scaledBoard.height) {
      const fix = await ImageManipulator.manipulateAsync(
        sliceBoardUri,
        [{ resize: { width: boardPx, height: boardPx } }],
        { format: ImageManipulator.SaveFormat.JPEG, compress: 0.88 }
      );
      deleteFileIfExists(sliceBoardUri);
      sliceBoardUri = fix.uri;
      boardLen = fix.width;
    }

    const pieces: GeneratedPiece[] = [];
    let pieceId = 0;
    const timestamp = Date.now();
    const n = gridSize;

    const piecesDir = new Directory(Paths.cache, 'puzzle_pieces');
    piecesDir.create({ idempotent: true });

    try {
      for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
          const ox = Math.floor((col * boardLen) / n);
          const oy = Math.floor((row * boardLen) / n);
          const endX = Math.floor(((col + 1) * boardLen) / n);
          const endY = Math.floor(((row + 1) * boardLen) / n);
          const cw = endX - ox;
          const ch = endY - oy;

          const pieceImage = await ImageManipulator.manipulateAsync(
            sliceBoardUri,
            [
              {
                crop: {
                  originX: ox,
                  originY: oy,
                  width: cw,
                  height: ch,
                },
              },
            ],
            { format: ImageManipulator.SaveFormat.JPEG, compress: 0.75 }
          );

          const destFile = new File(piecesDir, `piece_${timestamp}_${pieceId}.jpg`);
          const sourceTmp = new File(pieceImage.uri);
          if (destFile.exists) {
            destFile.delete();
          }
          sourceTmp.copy(destFile);
          deleteFileIfExists(pieceImage.uri);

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
    } finally {
      deleteFileIfExists(sliceBoardUri);
    }
  } finally {
    if (isWorkTemp) {
      deleteFileIfExists(workUri);
    }
  }
}

export function shuffleArray<T>(array: T[]): T[] {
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
