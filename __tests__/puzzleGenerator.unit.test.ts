jest.mock('expo-image-manipulator', () => ({}));
jest.mock('expo-file-system', () => ({
  Paths: { cache: '/tmp' },
  Directory: jest.fn(),
  File: jest.fn(),
}));
jest.mock('../src/utils/imagePreprocess', () => ({
  getImageDimensions: jest.fn(),
  downscaleImageUriIfLarge: jest.fn(),
}));

import { checkIfComplete, shuffleArray } from '../src/utils/puzzleGenerator';

describe('checkIfComplete', () => {
  it('returns true when every piece is in its correct position', () => {
    const pieces = [
      { correctPosition: 0, currentPosition: 0 },
      { correctPosition: 1, currentPosition: 1 },
      { correctPosition: 2, currentPosition: 2 },
    ];
    expect(checkIfComplete(pieces)).toBe(true);
  });

  it('returns false when one piece is wrong', () => {
    const pieces = [
      { correctPosition: 0, currentPosition: 0 },
      { correctPosition: 1, currentPosition: 2 },
      { correctPosition: 2, currentPosition: 1 },
    ];
    expect(checkIfComplete(pieces)).toBe(false);
  });

  it('returns false when a piece has null position (still in tray)', () => {
    const pieces = [
      { correctPosition: 0, currentPosition: 0 },
      { correctPosition: 1, currentPosition: null },
    ];
    expect(checkIfComplete(pieces)).toBe(false);
  });

  it('returns true for an empty array', () => {
    expect(checkIfComplete([])).toBe(true);
  });
});

describe('shuffleArray', () => {
  it('returns an array with the same length', () => {
    const input = [1, 2, 3, 4, 5];
    expect(shuffleArray(input)).toHaveLength(input.length);
  });

  it('contains exactly the same elements', () => {
    const input = [10, 20, 30, 40, 50];
    const result = shuffleArray(input);
    expect(result.sort((a, b) => a - b)).toEqual(input.sort((a, b) => a - b));
  });

  it('does not mutate the original array', () => {
    const input = [1, 2, 3, 4, 5];
    const copy = [...input];
    shuffleArray(input);
    expect(input).toEqual(copy);
  });

  it('returns an empty array when given an empty array', () => {
    expect(shuffleArray([])).toEqual([]);
  });

  it('returns single-element array unchanged', () => {
    expect(shuffleArray([42])).toEqual([42]);
  });
});
