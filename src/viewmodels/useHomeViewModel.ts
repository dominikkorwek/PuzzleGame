import { useState, useEffect, useCallback } from 'react';
import { GameRepository } from '../repositories/GameRepository';

interface HomeStats {
  totalCompleted: number;
  totalTime: number;
}

export function useHomeViewModel() {
  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [stats, setStats] = useState<HomeStats>({ totalCompleted: 0, totalTime: 0 });
  const [savedGameId, setSavedGameId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    const inProgress = await GameRepository.getInProgress();
    setHasSavedGame(!!inProgress);
    setSavedGameId(inProgress?.id ?? null);

    const totalCompleted = GameRepository.getCompletedCount();
    const totalTime = GameRepository.getTotalPlayTime();
    setStats({ totalCompleted, totalTime });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    hasSavedGame,
    savedGameId,
    stats,
    refresh: loadData,
  };
}
