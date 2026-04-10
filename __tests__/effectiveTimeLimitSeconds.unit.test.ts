jest.mock('react-native-toast-message', () => ({ show: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({}));
jest.mock('expo-file-system', () => ({
  Paths: { cache: '/tmp' },
  Directory: jest.fn(),
  File: jest.fn(),
}));
jest.mock('../src/repositories/GameRepository', () => ({ GameRepository: {} }));
jest.mock('../src/repositories/PuzzlePieceRepository', () => ({ PuzzlePieceRepository: {} }));
jest.mock('../src/db/schema', () => ({}));
jest.mock('../src/utils/imagePreprocess', () => ({}));

import { effectiveTimeLimitSeconds } from '../src/viewmodels/useGameViewModel';

describe('effectiveTimeLimitSeconds', () => {
  it('returns null for null input', () => {
    expect(effectiveTimeLimitSeconds(null)).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(effectiveTimeLimitSeconds(undefined)).toBeNull();
  });

  it('returns null for zero', () => {
    expect(effectiveTimeLimitSeconds(0)).toBeNull();
  });

  it('returns null for negative numbers', () => {
    expect(effectiveTimeLimitSeconds(-10)).toBeNull();
  });

  it('returns null for NaN', () => {
    expect(effectiveTimeLimitSeconds(NaN)).toBeNull();
  });

  it('returns null for Infinity', () => {
    expect(effectiveTimeLimitSeconds(Infinity)).toBeNull();
    expect(effectiveTimeLimitSeconds(-Infinity)).toBeNull();
  });

  it('returns the floored integer for a positive finite number', () => {
    expect(effectiveTimeLimitSeconds(120)).toBe(120);
    expect(effectiveTimeLimitSeconds(1)).toBe(1);
  });

  it('floors fractional values', () => {
    expect(effectiveTimeLimitSeconds(90.7)).toBe(90);
    expect(effectiveTimeLimitSeconds(0.9)).toBe(0);
  });
});
