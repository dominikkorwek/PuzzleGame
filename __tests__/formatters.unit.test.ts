import {
  formatTime,
  formatTimeClock,
  formatTimeMinutes,
  formatDifficulty,
} from '../src/utils/formatters';

describe('formatTime', () => {
  it('returns seconds only when under a minute', () => {
    expect(formatTime(0)).toBe('0s');
    expect(formatTime(45)).toBe('45s');
  });

  it('returns minutes and seconds when under an hour', () => {
    expect(formatTime(60)).toBe('1m 0s');
    expect(formatTime(125)).toBe('2m 5s');
  });

  it('returns hours, minutes and seconds for large values', () => {
    expect(formatTime(3600)).toBe('1h 0m 0s');
    expect(formatTime(3661)).toBe('1h 1m 1s');
    expect(formatTime(7384)).toBe('2h 3m 4s');
  });
});

describe('formatTimeClock', () => {
  it('pads single-digit values with leading zeros', () => {
    expect(formatTimeClock(0)).toBe('00:00:00');
    expect(formatTimeClock(5)).toBe('00:00:05');
  });

  it('formats multi-digit values correctly', () => {
    expect(formatTimeClock(3661)).toBe('01:01:01');
    expect(formatTimeClock(36000 + 1500 + 30)).toBe('10:25:30');
  });
});

describe('formatTimeMinutes', () => {
  it('returns minutes only when under an hour', () => {
    expect(formatTimeMinutes(0)).toBe('0m');
    expect(formatTimeMinutes(59)).toBe('0m');
    expect(formatTimeMinutes(60)).toBe('1m');
    expect(formatTimeMinutes(150)).toBe('2m');
  });

  it('returns hours and minutes for large values', () => {
    expect(formatTimeMinutes(3600)).toBe('1h 0m');
    expect(formatTimeMinutes(5400)).toBe('1h 30m');
  });
});

describe('formatDifficulty', () => {
  it('formats grid size into label with piece count', () => {
    expect(formatDifficulty(3)).toBe('3x3 (9 elementów)');
    expect(formatDifficulty(4)).toBe('4x4 (16 elementów)');
    expect(formatDifficulty(5)).toBe('5x5 (25 elementów)');
  });
});
