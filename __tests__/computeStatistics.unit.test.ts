jest.mock('../src/repositories/GameRepository', () => ({ GameRepository: {} }));

import { computeStatistics } from '../src/viewmodels/useStatisticsViewModel';
import type { GameWithRelations } from '../src/repositories/GameRepository';

function makeGame(overrides: {
  id: number;
  elapsedTimeSeconds: number;
  gridSize: number;
}): GameWithRelations {
  return {
    id: overrides.id,
    imageId: 1,
    difficultyId: 1,
    name: null,
    timeLimitSeconds: null,
    status: 'completed',
    startedAt: Date.now(),
    completedAt: Date.now(),
    elapsedTimeSeconds: overrides.elapsedTimeSeconds,
    image: { id: 1, libraryImageId: 1, uri: 'img.jpg', name: null, createdAt: Date.now() },
    difficulty: {
      id: 1,
      gridSize: overrides.gridSize,
      label: `${overrides.gridSize}x${overrides.gridSize}`,
      pieceCount: overrides.gridSize * overrides.gridSize,
    },
    pieces: [],
  };
}

describe('computeStatistics', () => {
  it('returns all-null stats for an empty array', () => {
    const result = computeStatistics([]);
    expect(result.totalGames).toBe(0);
    expect(result.minTime).toBeNull();
    expect(result.maxTime).toBeNull();
    expect(result.avgTime).toBeNull();
    expect(result.fastestHardest).toBeNull();
    expect(result.slowestEasiest).toBeNull();
  });

  it('computes correct stats for a single game', () => {
    const game = makeGame({ id: 1, elapsedTimeSeconds: 120, gridSize: 3 });
    const result = computeStatistics([game]);

    expect(result.totalGames).toBe(1);
    expect(result.minTime).toBe(120);
    expect(result.maxTime).toBe(120);
    expect(result.avgTime).toBe(120);
    expect(result.minDifficulty).toBe(3);
    expect(result.maxDifficulty).toBe(3);
    expect(result.mostCommonDifficulty).toBe(3);
    expect(result.fastestHardest?.id).toBe(1);
    expect(result.slowestEasiest?.id).toBe(1);
  });

  it('computes min/max/avg time across multiple games', () => {
    const games = [
      makeGame({ id: 1, elapsedTimeSeconds: 60, gridSize: 3 }),
      makeGame({ id: 2, elapsedTimeSeconds: 120, gridSize: 3 }),
      makeGame({ id: 3, elapsedTimeSeconds: 180, gridSize: 3 }),
    ];
    const result = computeStatistics(games);

    expect(result.minTime).toBe(60);
    expect(result.maxTime).toBe(180);
    expect(result.avgTime).toBe(120);
  });

  it('picks the most common difficulty', () => {
    const games = [
      makeGame({ id: 1, elapsedTimeSeconds: 60, gridSize: 3 }),
      makeGame({ id: 2, elapsedTimeSeconds: 90, gridSize: 3 }),
      makeGame({ id: 3, elapsedTimeSeconds: 200, gridSize: 5 }),
    ];
    const result = computeStatistics(games);

    expect(result.mostCommonDifficulty).toBe(3);
  });

  it('finds the fastest game on the hardest difficulty', () => {
    const games = [
      makeGame({ id: 1, elapsedTimeSeconds: 300, gridSize: 5 }),
      makeGame({ id: 2, elapsedTimeSeconds: 100, gridSize: 5 }),
      makeGame({ id: 3, elapsedTimeSeconds: 50, gridSize: 3 }),
    ];
    const result = computeStatistics(games);

    expect(result.maxDifficulty).toBe(5);
    expect(result.fastestHardest?.id).toBe(2);
  });

  it('finds the slowest game on the easiest difficulty', () => {
    const games = [
      makeGame({ id: 1, elapsedTimeSeconds: 60, gridSize: 3 }),
      makeGame({ id: 2, elapsedTimeSeconds: 200, gridSize: 3 }),
      makeGame({ id: 3, elapsedTimeSeconds: 150, gridSize: 5 }),
    ];
    const result = computeStatistics(games);

    expect(result.minDifficulty).toBe(3);
    expect(result.slowestEasiest?.id).toBe(2);
  });

  it('floors the average time', () => {
    const games = [
      makeGame({ id: 1, elapsedTimeSeconds: 10, gridSize: 3 }),
      makeGame({ id: 2, elapsedTimeSeconds: 11, gridSize: 3 }),
    ];
    const result = computeStatistics(games);

    expect(result.avgTime).toBe(10); // (10+11)/2 = 10.5 → floor → 10
  });
});
