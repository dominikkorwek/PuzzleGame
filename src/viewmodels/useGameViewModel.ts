import { useState, useEffect, useCallback, useRef } from 'react';
import Toast from 'react-native-toast-message';
import { GameRepository, GameWithRelations } from '../repositories/GameRepository';
import { PuzzlePieceRepository } from '../repositories/PuzzlePieceRepository';
import { PuzzlePiece } from '../db/schema';
import { checkIfComplete } from '../utils/puzzleGenerator';

interface GameState {
  game: GameWithRelations | null;
  pieces: PuzzlePiece[];
  selectedPieceId: number | null;
  elapsedTime: number;
  isPaused: boolean;
  showPauseModal: boolean;
  showCompleteModal: boolean;
  isLoading: boolean;
}

export function useGameViewModel(gameId: number, resume: boolean) {
  const [state, setState] = useState<GameState>({
    game: null,
    pieces: [],
    selectedPieceId: null,
    elapsedTime: 0,
    isPaused: false,
    showPauseModal: false,
    showCompleteModal: false,
    isLoading: true,
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoSaveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadGame = useCallback(async () => {
    const game = await GameRepository.getById(gameId);
    if (!game) return;

    const elapsed = resume ? game.elapsedTimeSeconds : 0;
    setState((prev) => ({
      ...prev,
      game,
      pieces: game.pieces ?? [],
      elapsedTime: elapsed,
      isLoading: false,
    }));
  }, [gameId, resume]);

  useEffect(() => {
    loadGame();
  }, [loadGame]);

  useEffect(() => {
    if (state.isLoading || state.isPaused || state.showCompleteModal) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setState((prev) => {
        const newTime = prev.elapsedTime + 1;
        if (prev.game?.timeLimitSeconds && newTime >= prev.game.timeLimitSeconds) {
          Toast.show({ type: 'error', text1: 'Czas się skończył!' });
          return { ...prev, elapsedTime: newTime, isPaused: true, showPauseModal: true };
        }
        return { ...prev, elapsedTime: newTime };
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.isLoading, state.isPaused, state.showCompleteModal]);

  useEffect(() => {
    if (state.isLoading || state.showCompleteModal) return;

    autoSaveRef.current = setInterval(() => {
      saveGame();
    }, 10000);

    return () => {
      if (autoSaveRef.current) clearInterval(autoSaveRef.current);
    };
  }, [state.isLoading, state.showCompleteModal, state.pieces, state.elapsedTime]);

  const saveGame = useCallback(() => {
    if (!state.game) return;
    GameRepository.update(state.game.id, { elapsedTimeSeconds: state.elapsedTime });
    state.pieces.forEach((p) => {
      PuzzlePieceRepository.updatePosition(p.id, p.currentPosition);
    });
  }, [state.game, state.pieces, state.elapsedTime]);

  const selectPiece = (pieceId: number) => {
    setState((prev) => ({
      ...prev,
      selectedPieceId: prev.selectedPieceId === pieceId ? null : pieceId,
    }));
  };

  const placePiece = (position: number) => {
    setState((prev) => {
      if (prev.selectedPieceId === null) return prev;

      const pieceAtPosition = prev.pieces.find((p) => p.currentPosition === position);
      const newPieces = prev.pieces.map((p) => {
        if (p.id === prev.selectedPieceId) {
          return { ...p, currentPosition: position };
        }
        if (pieceAtPosition && p.id === pieceAtPosition.id) {
          return { ...p, currentPosition: null };
        }
        return p;
      });

      const isComplete = checkIfComplete(newPieces);
      if (isComplete && prev.game) {
        GameRepository.update(prev.game.id, {
          status: 'completed',
          completedAt: Date.now(),
          elapsedTimeSeconds: prev.elapsedTime,
        });
        newPieces.forEach((p) => {
          PuzzlePieceRepository.updatePosition(p.id, p.currentPosition);
        });
      }

      return {
        ...prev,
        pieces: newPieces,
        selectedPieceId: null,
        showCompleteModal: isComplete,
      };
    });
  };

  const handleBoardSlotPress = (position: number) => {
    const pieceInSlot = state.pieces.find((p) => p.currentPosition === position);
    if (pieceInSlot && state.selectedPieceId !== null) {
      placePiece(position);
    } else if (pieceInSlot && state.selectedPieceId === null) {
      // occupied slot with no selection -- no action
    } else {
      placePiece(position);
    }
  };

  const pause = () => setState((prev) => ({ ...prev, isPaused: true, showPauseModal: true }));
  const resumeGame = () => setState((prev) => ({ ...prev, isPaused: false, showPauseModal: false }));

  const resetGame = () => {
    if (!state.game) return;
    const newPieces = state.pieces.map((p) => ({ ...p, currentPosition: null }));
    newPieces.forEach((p) => PuzzlePieceRepository.updatePosition(p.id, null));
    GameRepository.update(state.game.id, { elapsedTimeSeconds: 0 });
    setState((prev) => ({
      ...prev,
      pieces: newPieces,
      elapsedTime: 0,
      selectedPieceId: null,
      isPaused: false,
      showPauseModal: false,
    }));
    Toast.show({ type: 'success', text1: 'Gra zresetowana!' });
  };

  const saveAndExit = () => {
    saveGame();
  };

  const dismissComplete = () => {
    setState((prev) => ({ ...prev, showCompleteModal: false }));
  };

  const pieces = state.pieces ?? [];
  const placedPieces = pieces.filter((p) => p.currentPosition !== null).length;
  const totalPieces = pieces.length;
  const progress = totalPieces > 0 ? (placedPieces / totalPieces) * 100 : 0;
  const availablePieces = pieces.filter((p) => p.currentPosition === null);

  return {
    ...state,
    placedPieces,
    totalPieces,
    progress,
    availablePieces,
    selectPiece,
    placePiece,
    handleBoardSlotPress,
    pause,
    resumeGame,
    resetGame,
    saveAndExit,
    saveGame,
    dismissComplete,
  };
}
