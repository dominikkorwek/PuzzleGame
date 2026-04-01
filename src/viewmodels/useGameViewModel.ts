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

export function useGameViewModel(gameId: number) {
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

  const gameIdRef = useRef(gameId);
  gameIdRef.current = gameId;

  const lastTapRef = useRef<{ position: number; time: number } | null>(null);

  const loadGame = useCallback(async () => {
    const game = await GameRepository.getById(gameId);
    if (!game) return;

    setState((prev) => ({
      ...prev,
      game,
      pieces: game.pieces ?? [],
      elapsedTime: game.elapsedTimeSeconds,
      isLoading: false,
    }));
  }, [gameId]);

  useEffect(() => {
    loadGame();
  }, [loadGame]);

  useEffect(() => {
    if (state.isLoading || state.isPaused || state.showCompleteModal || !state.game) {
      return;
    }

    const interval = setInterval(() => {
      setState((prev) => {
        if (!prev.game) return prev;

        const newTime = prev.elapsedTime + 1;

        GameRepository.update(prev.game.id, { elapsedTimeSeconds: newTime });

        if (prev.game.timeLimitSeconds && newTime >= prev.game.timeLimitSeconds) {
          Toast.show({ type: 'error', text1: 'Czas się skończył!' });
          return { ...prev, elapsedTime: newTime, isPaused: true, showPauseModal: true };
        }
        return { ...prev, elapsedTime: newTime };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state.isLoading, state.isPaused, state.showCompleteModal, state.game]);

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
      const selectedPiece = prev.pieces.find((p) => p.id === prev.selectedPieceId);

      const newPieces = prev.pieces.map((p) => {
        if (p.id === prev.selectedPieceId) {
          return { ...p, currentPosition: position };
        }
        if (pieceAtPosition && p.id === pieceAtPosition.id) {
          return { ...p, currentPosition: null };
        }
        return p;
      });

      if (selectedPiece) {
        PuzzlePieceRepository.updatePosition(selectedPiece.id, position);
      }
      if (pieceAtPosition) {
        PuzzlePieceRepository.updatePosition(pieceAtPosition.id, null);
      }

      const isComplete = checkIfComplete(newPieces);
      if (isComplete && prev.game) {
        GameRepository.update(prev.game.id, {
          status: 'completed',
          completedAt: Date.now(),
          elapsedTimeSeconds: prev.elapsedTime,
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

  const removePieceFromBoard = (piece: PuzzlePiece | null) => {
    if (!piece) return;
    PuzzlePieceRepository.updatePosition(piece.id, null);
    setState((prev) => ({
      ...prev,
      pieces: prev.pieces.map((p) =>
        p.id === piece.id ? { ...p, currentPosition: null } : p
      ),
    }));
  };

  const handleBoardSlotPress = (position: number) => {
    const now = Date.now();
    const last = lastTapRef.current;
    const isDoubleTap = last !== null && last.position === position && now - last.time < 300;
    lastTapRef.current = { position, time: now };

    const pieceInSlot = state.pieces.find((p) => p.currentPosition === position);

    if (pieceInSlot && state.selectedPieceId !== null) {
      placePiece(position);
    } else if (pieceInSlot && state.selectedPieceId === null && isDoubleTap) {
      removePieceFromBoard(pieceInSlot);
    } else {
      placePiece(position);
    }
  };

  const pause = () => setState((prev) => ({ ...prev, isPaused: true, showPauseModal: true }));
  const resumeGame = () => setState((prev) => ({ ...prev, isPaused: false, showPauseModal: false }));

  const resetGame = () => {
    if (!state.game) return;
    PuzzlePieceRepository.resetPositions(state.game.id);
    GameRepository.update(state.game.id, { elapsedTimeSeconds: 0 });
    setState((prev) => ({
      ...prev,
      pieces: prev.pieces.map((p) => ({ ...p, currentPosition: null })),
      elapsedTime: 0,
      selectedPieceId: null,
      isPaused: false,
      showPauseModal: false,
    }));
    Toast.show({ type: 'success', text1: 'Gra zresetowana!' });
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
    dismissComplete,
  };
}
