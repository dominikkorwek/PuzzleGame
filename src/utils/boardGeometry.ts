export interface BoardRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function pagePointInRect(pageX: number, pageY: number, rect: BoardRect): boolean {
  return (
    pageX >= rect.x &&
    pageY >= rect.y &&
    pageX <= rect.x + rect.width &&
    pageY <= rect.y + rect.height
  );
}

/** Zwraca indeks pola 0..gridSize²-1 albo null, gdy punkt nie leży na planszy. */
export function boardCellAtPagePoint(
  pageX: number,
  pageY: number,
  board: BoardRect,
  gridSize: number
): number | null {
  const relX = pageX - board.x;
  const relY = pageY - board.y;
  if (relX < 0 || relY < 0 || relX > board.width || relY > board.height) {
    return null;
  }
  const cellW = board.width / gridSize;
  const cellH = board.height / gridSize;
  const col = Math.min(gridSize - 1, Math.max(0, Math.floor(relX / cellW)));
  const row = Math.min(gridSize - 1, Math.max(0, Math.floor(relY / cellH)));
  return row * gridSize + col;
}
