import { Directory, File, Paths } from 'expo-file-system';
import { getImageDimensions, downscaleImageUriIfLarge, workDir } from './imagePreprocess';
import { decodeFileUri, manipulateToFile } from './fileUri';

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

  const boardFile = new File(workDir(), `board_${Date.now()}.jpg`);
  try {
    const boardPx = boardPixelsForGrid(gridSize);
    const { width, height } = await getImageDimensions(workUri);
    if (width <= 0 || height <= 0) {
      throw new Error('Nieprawidłowe wymiary obrazu');
    }

    // resize do kwadratu boardPx×boardPx — wynik zawsze kwadratowy
    const board = await manipulateToFile(
      workUri,
      [{ resize: { width: boardPx, height: boardPx } }],
      boardFile,
      0.88
    );
    const boardLen = board.width;

    const pieces: GeneratedPiece[] = [];
    let pieceId = 0;
    const timestamp = Date.now();
    const n = gridSize;

    const piecesDir = new Directory(Paths.document, 'puzzle_pieces');
    piecesDir.create({ idempotent: true });

    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        const ox = Math.floor((col * boardLen) / n);
        const oy = Math.floor((row * boardLen) / n);
        const endX = Math.floor(((col + 1) * boardLen) / n);
        const endY = Math.floor(((row + 1) * boardLen) / n);
        const cw = endX - ox;
        const ch = endY - oy;

        const destFile = new File(piecesDir, `piece_${timestamp}_${pieceId}.jpg`);
        await manipulateToFile(
          boardFile.uri,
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
          destFile,
          0.75
        );

        pieces.push({
          correctPosition: pieceId,
          gridX: col,
          gridY: row,
          imageUri: decodeFileUri(destFile.uri),
        });

        pieceId++;
      }
    }

    return shuffleArray(pieces);
  } finally {
    deleteFileIfExists(boardFile.uri);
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
