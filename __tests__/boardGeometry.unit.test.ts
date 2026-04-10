import { pagePointInRect, boardCellAtPagePoint, BoardRect } from '../src/utils/boardGeometry';

const rect: BoardRect = { x: 100, y: 200, width: 300, height: 300 };

describe('pagePointInRect', () => {
  it('returns true for a point inside the rectangle', () => {
    expect(pagePointInRect(200, 300, rect)).toBe(true);
  });

  it('returns true for a point on the edge', () => {
    expect(pagePointInRect(100, 200, rect)).toBe(true);
    expect(pagePointInRect(400, 500, rect)).toBe(true);
  });

  it('returns false for a point outside the rectangle', () => {
    expect(pagePointInRect(50, 300, rect)).toBe(false);
    expect(pagePointInRect(200, 600, rect)).toBe(false);
    expect(pagePointInRect(500, 300, rect)).toBe(false);
  });
});

describe('boardCellAtPagePoint', () => {
  const board: BoardRect = { x: 0, y: 0, width: 300, height: 300 };

  it('returns null when the point is outside the board', () => {
    expect(boardCellAtPagePoint(-1, 150, board, 3)).toBeNull();
    expect(boardCellAtPagePoint(150, -1, board, 3)).toBeNull();
    expect(boardCellAtPagePoint(301, 150, board, 3)).toBeNull();
    expect(boardCellAtPagePoint(150, 301, board, 3)).toBeNull();
  });

  it('maps top-left corner to cell 0', () => {
    expect(boardCellAtPagePoint(0, 0, board, 3)).toBe(0);
  });

  it('maps centre of the board to the correct cell on a 3x3 grid', () => {
    expect(boardCellAtPagePoint(150, 150, board, 3)).toBe(4);
  });

  it('maps bottom-right area to the last cell', () => {
    expect(boardCellAtPagePoint(299, 299, board, 3)).toBe(8);
  });

  it('works with different grid sizes', () => {
    expect(boardCellAtPagePoint(75, 75, board, 4)).toBe(5);
    // row=1 (75/75=1), col=1 (75/75=1) → 1*4+1 = 5
  });

  it('handles an offset board position', () => {
    const offset: BoardRect = { x: 50, y: 50, width: 300, height: 300 };
    expect(boardCellAtPagePoint(50, 50, offset, 3)).toBe(0);
    expect(boardCellAtPagePoint(200, 200, offset, 3)).toBe(4);
  });
});
