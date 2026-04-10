import { useState, useEffect } from 'react';
import { GameRepository, GameWithRelations } from '../repositories/GameRepository';

export interface Statistics {
  totalGames: number;
  minTime: number | null;
  maxTime: number | null;
  avgTime: number | null;
  minDifficulty: number | null;
  maxDifficulty: number | null;
  mostCommonDifficulty: number | null;
  fastestHardest: GameWithRelations | null;
  slowestEasiest: GameWithRelations | null;
}

const EMPTY_STATS: Statistics = {
  totalGames: 0,
  minTime: null,
  maxTime: null,
  avgTime: null,
  minDifficulty: null,
  maxDifficulty: null,
  mostCommonDifficulty: null,
  fastestHardest: null,
  slowestEasiest: null,
};

export function computeStatistics(completed: GameWithRelations[]): Statistics {
  if (completed.length === 0) return { ...EMPTY_STATS };

  const times = completed.map((g) => g.elapsedTimeSeconds);
  const difficulties = completed.map((g) => g.difficulty.gridSize);

  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);
  const avgTime = Math.floor(times.reduce((sum, t) => sum + t, 0) / times.length);

  const minDifficulty = Math.min(...difficulties);
  const maxDifficulty = Math.max(...difficulties);

  const difficultyCount: Record<number, number> = {};
  difficulties.forEach((d) => {
    difficultyCount[d] = (difficultyCount[d] || 0) + 1;
  });
  const mostCommonDifficulty = parseInt(
    Object.keys(difficultyCount).reduce((a, b) =>
      difficultyCount[parseInt(a)] > difficultyCount[parseInt(b)] ? a : b
    )
  );

  const hardestGames = completed.filter((g) => g.difficulty.gridSize === maxDifficulty);
  const fastestHardest = hardestGames.reduce<GameWithRelations | null>((fastest, game) => {
    if (!fastest || game.elapsedTimeSeconds < fastest.elapsedTimeSeconds) return game;
    return fastest;
  }, null);

  const easiestGames = completed.filter((g) => g.difficulty.gridSize === minDifficulty);
  const slowestEasiest = easiestGames.reduce<GameWithRelations | null>((slowest, game) => {
    if (!slowest || game.elapsedTimeSeconds > slowest.elapsedTimeSeconds) return game;
    return slowest;
  }, null);

  return {
    totalGames: completed.length,
    minTime,
    maxTime,
    avgTime,
    minDifficulty,
    maxDifficulty,
    mostCommonDifficulty,
    fastestHardest,
    slowestEasiest,
  };
}

export function useStatisticsViewModel() {
  const [stats, setStats] = useState<Statistics>({ ...EMPTY_STATS });

  useEffect(() => {
    (async () => {
      const completed = await GameRepository.getCompleted();
      setStats(computeStatistics(completed));
    })();
  }, []);

  return stats;
}
