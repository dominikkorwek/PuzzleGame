import { useState, useEffect, useCallback, useRef } from 'react';
import Toast from 'react-native-toast-message';
import { GameRepository, GameWithRelations } from '../repositories/GameRepository';
import { PuzzlePieceRepository } from '../repositories/PuzzlePieceRepository';
import { PuzzlePiece } from '../db/schema';
import { checkIfComplete } from '../utils/puzzleGenerator';

const ELAPSED_DB_EVERY_SEC = 5;

export function effectiveTimeLimitSeconds(raw: number | null | undefined): number | null {
  if (raw == null) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.floor(n);
}

interface GameState {
  game: GameWithRelations | null;
  pieces: PuzzlePiece[];
  selectedPieceId: number | null;
  elapsedTime: number;
  isPaused: boolean;
  showPauseModal: boolean;
  showCompleteModal: boolean;
  isLoading: boolean;
  timeExpired: boolean;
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
    timeExpired: false,
  });

  const screenFocusedRef = useRef(true);

  const gameIdRef = useRef(gameId);
  gameIdRef.current = gameId;

  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    return () => {
      const s = stateRef.current;
      if (s.game && !s.isLoading) {
        GameRepository.update(s.game.id, { elapsedTimeSeconds: s.elapsedTime });
      }
    };
  }, []);

  const loadGame = useCallback(async () => {
    const game = await GameRepository.getById(gameId);
    if (!game) return;

    const isTimeExpired = game.status === 'time_expired';

    setState((prev) => ({
      ...prev,
      game,
      pieces: game.pieces ?? [],
      elapsedTime: Number(game.elapsedTimeSeconds) || 0,
      isLoading: false,
      timeExpired: isTimeExpired,
      isPaused: isTimeExpired,
      showPauseModal: isTimeExpired,
    }));
  }, [gameId]);

  useEffect(() => {
    loadGame();
  }, [loadGame]);

  const gameIdForTimer = state.game?.id ?? null;
  const gameStatus = state.game?.status;

  useEffect(() => {
    if (
      state.isLoading ||
      state.isPaused ||
      state.showCompleteModal ||
      gameIdForTimer == null ||
      gameStatus !== 'in_progress'
    ) {
      return;
    }

    let lastTickAt = Date.now();

    const interval = setInterval(() => {
      if (!screenFocusedRef.current) return;

      const now = Date.now();
      const rawDelta = Math.round((now - lastTickAt) / 1000);
      const deltaSec = Math.max(1, rawDelta);
      lastTickAt = now;

      setState((prev) => {
        if (!prev.game || prev.game.status !== 'in_progress') return prev;

        const elapsedRaw = Number(prev.elapsedTime);
        const baseElapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;
        const newTime = baseElapsed + deltaSec;
        const limitSec = effectiveTimeLimitSeconds(prev.game.timeLimitSeconds);

        if (limitSec !== null && newTime >= limitSec) {
          GameRepository.update(prev.game.id, {
            elapsedTimeSeconds: newTime,
            status: 'time_expired',
          });
          queueMicrotask(() => {
            Toast.show({ type: 'error', text1: 'Czas się skończył!' });
          });
          return {
            ...prev,
            game: { ...prev.game, status: 'time_expired' },
            elapsedTime: newTime,
            isPaused: true,
            showPauseModal: true,
            timeExpired: true,
          };
        }

        if (newTime % ELAPSED_DB_EVERY_SEC === 0) {
          GameRepository.update(prev.game.id, { elapsedTimeSeconds: newTime });
        }

        return { ...prev, elapsedTime: newTime };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state.isLoading, state.isPaused, state.showCompleteModal, gameIdForTimer, gameStatus]);

  const selectPiece = useCallback((pieceId: number) => {
    setState((prev) => {
      if (prev.isPaused || prev.timeExpired) return prev;
      return {
        ...prev,
        selectedPieceId: prev.selectedPieceId === pieceId ? null : pieceId,
      };
    });
  }, []);

  const applyPlaceOrMovePiece = useCallback((prev: GameState, pieceId: number, targetPosition: number): GameState | null => {
    const moving = prev.pieces.find((p) => p.id === pieceId);
    if (!moving) return null;

    const fromPos = moving.currentPosition;
    if (fromPos === targetPosition) return null;

    const atTarget = prev.pieces.find((p) => p.currentPosition === targetPosition);

    const afterMove = (newPieces: PuzzlePiece[]): GameState => {
      const isComplete = checkIfComplete(newPieces);
      const completedAt = Date.now();
      if (isComplete && prev.game) {
        GameRepository.update(prev.game.id, {
          status: 'completed',
          completedAt,
          elapsedTimeSeconds: prev.elapsedTime,
        });
      }
      return {
        ...prev,
        game:
          isComplete && prev.game
            ? {
                ...prev.game,
                status: 'completed',
                completedAt,
                elapsedTimeSeconds: prev.elapsedTime,
              }
            : prev.game,
        pieces: newPieces,
        selectedPieceId: null,
        showCompleteModal: isComplete,
      };
    };

    if (fromPos === null) {
      const newPieces = prev.pieces.map((p) => {
        if (p.id === pieceId) return { ...p, currentPosition: targetPosition };
        if (atTarget && p.id === atTarget.id) return { ...p, currentPosition: null };
        return p;
      });
      PuzzlePieceRepository.updatePosition(moving.id, targetPosition);
      if (atTarget) PuzzlePieceRepository.updatePosition(atTarget.id, null);
      return afterMove(newPieces);
    }

    if (!atTarget) {
      const newPieces = prev.pieces.map((p) =>
        p.id === pieceId ? { ...p, currentPosition: targetPosition } : p
      );
      PuzzlePieceRepository.updatePosition(moving.id, targetPosition);
      return afterMove(newPieces);
    }

    const newPieces = prev.pieces.map((p) => {
      if (p.id === pieceId) return { ...p, currentPosition: targetPosition };
      if (p.id === atTarget.id) return { ...p, currentPosition: fromPos };
      return p;
    });
    PuzzlePieceRepository.updatePosition(moving.id, targetPosition);
    PuzzlePieceRepository.updatePosition(atTarget.id, fromPos);
    return afterMove(newPieces);
  }, []);

  const placePieceById = useCallback((pieceId: number, position: number) => {
    setState((prev) => {
      if (prev.isPaused || prev.timeExpired) return prev;
      const next = applyPlaceOrMovePiece(prev, pieceId, position);
      return next ?? prev;
    });
  }, [applyPlaceOrMovePiece]);

  const returnPieceToTray = useCallback((pieceId: number) => {
    setState((prev) => {
      if (prev.isPaused || prev.timeExpired) return prev;
      const piece = prev.pieces.find((p) => p.id === pieceId);
      if (!piece || piece.currentPosition === null) return prev;

      PuzzlePieceRepository.updatePosition(pieceId, null);
      const newPieces = prev.pieces.map((p) =>
        p.id === pieceId ? { ...p, currentPosition: null } : p
      );

      if (prev.game?.status === 'completed') {
        GameRepository.update(prev.game.id, {
          status: 'in_progress',
          completedAt: null,
        });
        return {
          ...prev,
          game: { ...prev.game, status: 'in_progress', completedAt: null },
          pieces: newPieces,
          selectedPieceId: null,
          showCompleteModal: false,
        };
      }

      return {
        ...prev,
        pieces: newPieces,
        selectedPieceId: null,
      };
    });
  }, []);

  const tapBoardCell = useCallback((position: number) => {
    setState((prev) => {
      if (prev.isPaused || prev.timeExpired) return prev;
      const pieceHere = prev.pieces.find((p) => p.currentPosition === position);

      if (!pieceHere) {
        if (prev.selectedPieceId === null) return prev;
        const next = applyPlaceOrMovePiece(prev, prev.selectedPieceId, position);
        return next ?? prev;
      }

      if (prev.selectedPieceId === null) {
        return { ...prev, selectedPieceId: pieceHere.id };
      }

      if (prev.selectedPieceId === pieceHere.id) {
        return { ...prev, selectedPieceId: null };
      }

      const next = applyPlaceOrMovePiece(prev, prev.selectedPieceId, position);
      return next ?? prev;
    });
  }, [applyPlaceOrMovePiece]);

  const pause = () =>
    setState((prev) => {
      if (prev.timeExpired) return prev;
      if (prev.game) {
        GameRepository.update(prev.game.id, {
          elapsedTimeSeconds: Number(prev.elapsedTime) || 0,
        });
      }
      return { ...prev, isPaused: true, showPauseModal: true };
    });
  const resumeGame = () =>
    setState((prev) => {
      if (prev.timeExpired) return prev;
      return { ...prev, isPaused: false, showPauseModal: false };
    });

  const resetGame = () => {
    if (!state.game) return;
    GameRepository.restartSession(state.game.id);
    setState((prev) => ({
      ...prev,
      game: prev.game ? { ...prev.game, status: 'in_progress' } : null,
      pieces: prev.pieces.map((p) => ({ ...p, currentPosition: null })),
      elapsedTime: 0,
      selectedPieceId: null,
      isPaused: false,
      showPauseModal: false,
      timeExpired: false,
    }));
    queueMicrotask(() => {
      Toast.show({ type: 'success', text1: 'Gra zresetowana!' });
    });
  };

  const setScreenFocused = useCallback((focused: boolean) => {
    screenFocusedRef.current = focused;
  }, []);

  const dismissPause = () => {
    setState((prev) => ({ ...prev, showPauseModal: false }));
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
    placePieceById,
    returnPieceToTray,
    tapBoardCell,
    pause,
    resumeGame,
    resetGame,
    setScreenFocused,
    dismissPause,
    dismissComplete,
  };
}
