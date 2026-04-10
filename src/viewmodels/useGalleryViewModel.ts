import { useState, useEffect, useCallback } from 'react';
import Toast from 'react-native-toast-message';
import { GameRepository, GameWithRelations, GameLite } from '../repositories/GameRepository';

type SortBy = 'newest' | 'oldest' | 'hardest';

export function useGalleryViewModel() {
  const [allGames, setAllGames] = useState<GameLite[]>([]);
  const [sortBy, setSortBy] = useState<SortBy>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGame, setSelectedGame] = useState<GameWithRelations | null>(null);

  const loadGames = useCallback(async () => {
    const games = await GameRepository.getAllGamesLite();
    setAllGames(games);
  }, []);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const sortedGames = [...allGames].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return b.startedAt - a.startedAt;
      case 'oldest':
        return a.startedAt - b.startedAt;
      case 'hardest': {
        const gridDiff = b.difficulty.gridSize - a.difficulty.gridSize;
        if (gridDiff !== 0) return gridDiff;
        return b.elapsedTimeSeconds - a.elapsedTimeSeconds;
      }
      default:
        return 0;
    }
  });

  const filteredGames = sortedGames.filter((game) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (game.name || '').toLowerCase().includes(query);
  });

  const completedCount = allGames.filter((g) => g.status === 'completed').length;
  const inProgressCount = allGames.filter((g) => g.status === 'in_progress').length;
  const timeExpiredCount = allGames.filter((g) => g.status === 'time_expired').length;

  const selectGame = useCallback(async (game: GameLite) => {
    const full = await GameRepository.getById(game.id);
    if (full) setSelectedGame(full);
  }, []);

  const deleteGame = (id: number) => {
    GameRepository.deleteGame(id);
    setSelectedGame(null);
    loadGames();
    Toast.show({ type: 'success', text1: 'Puzzle zostało usunięte' });
  };

  const renameGame = (id: number, newName: string) => {
    GameRepository.update(id, { name: newName.trim() || null });
    setSelectedGame((prev) => (prev ? { ...prev, name: newName.trim() || null } : null));
    loadGames();
    Toast.show({ type: 'success', text1: 'Nazwa została zmieniona' });
  };

  const restartGame = (id: number) => {
    GameRepository.restartSession(id);
    setSelectedGame(null);
    loadGames();
    queueMicrotask(() => {
      Toast.show({ type: 'success', text1: 'Możesz zagrać od nowa' });
    });
  };

  return {
    games: filteredGames,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    selectedGame,
    setSelectedGame,
    selectGame,
    completedCount,
    inProgressCount,
    timeExpiredCount,
    deleteGame,
    renameGame,
    restartGame,
    refresh: loadGames,
  };
}
