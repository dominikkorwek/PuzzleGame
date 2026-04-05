import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { GradientBackground } from '../components/GradientBackground';
import { AppCard } from '../components/AppCard';
import { ProgressBar } from '../components/ProgressBar';
import { PuzzleBoard } from '../components/PuzzleBoard';
import { PieceTray } from '../components/PieceTray';
import { PauseModal } from '../components/PauseModal';
import { CompleteModal } from '../components/CompleteModal';
import { ConfettiAnimation } from '../components/ConfettiAnimation';
import { DragGhostOverlay } from '../components/DragGhostOverlay';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useGameViewModel } from '../../viewmodels/useGameViewModel';
import { formatTimeClock } from '../../utils/formatters';
import { BoardRect, boardCellAtPagePoint, pagePointInRect } from '../../utils/boardGeometry';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Game'>;
type GameRoute = RouteProp<RootStackParamList, 'Game'>;

interface DragSession {
  pieceId: number;
  imageUri: string;
  pageX: number;
  pageY: number;
}

interface LightDrag {
  pieceId: number;
  imageUri: string;
}

export default function GameScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<GameRoute>();
  const { gameId } = route.params;

  const vm = useGameViewModel(gameId);

  const [boardRect, setBoardRect] = useState<BoardRect | null>(null);
  const boardRectRef = useRef<BoardRect | null>(null);
  const trayRectRef = useRef<BoardRect | null>(null);
  const boardGridRef = useRef<View | null>(null);
  const trayRef = useRef<View | null>(null);
  const [lightDrag, setLightDrag] = useState<LightDrag | null>(null);
  const draggingRef = useRef<DragSession | null>(null);
  const mountedRef = useRef(true);
  const vmRef = useRef(vm);
  vmRef.current = vm;
  const gridSizeRef = useRef(3);

  const getDragging = useCallback(() => draggingRef.current, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const onGridMeasured = useCallback((rect: BoardRect) => {
    boardRectRef.current = rect;
    if (!mountedRef.current) return;
    setBoardRect(rect);
  }, []);

  const onTrayMeasured = useCallback((rect: BoardRect) => {
    trayRectRef.current = rect;
  }, []);

  const handlePieceDragStart = useCallback((pieceId: number, pageX: number, pageY: number) => {
    const v = vmRef.current;
    if (v.isPaused || v.timeExpired) return;
    const p = v.pieces.find((x) => x.id === pieceId);
    if (!p) return;
    draggingRef.current = { pieceId, imageUri: p.imageUri, pageX, pageY };
    if (!mountedRef.current) return;
    setLightDrag({ pieceId, imageUri: p.imageUri });
  }, []);

  const handlePieceDragMove = useCallback((pageX: number, pageY: number) => {
    const cur = draggingRef.current;
    if (!cur) return;
    draggingRef.current = { ...cur, pageX, pageY };
  }, []);

  /** Kawałek z planszy → zdejmij do tacki; kawałek z tacki (samo zaznaczenie) → zniesiew zaznaczenie. */
  const onDropOrClearSelectionPress = useCallback(() => {
    const v = vmRef.current;
    const sid = v.selectedPieceId;
    if (sid === null) return;
    const p = v.pieces.find((x) => x.id === sid);
    if (!p) return;
    if (p.currentPosition !== null) {
      v.returnPieceToTray(sid);
    } else {
      v.selectPiece(sid);
    }
  }, []);

  /** Tap na miniaturę w tacce: zwykłe zaznaczanie / odznaczanie. Gdy z planszy jest zaznaczony kawałek — odkłada go do tacki bez zaznaczania żadnego kawałka. */
  const handleTrayPiecePress = useCallback((pieceId: number) => {
    const v = vmRef.current;
    const sid = v.selectedPieceId;
    if (sid !== null) {
      const selected = v.pieces.find((x) => x.id === sid);
      if (selected && selected.currentPosition !== null) {
        v.returnPieceToTray(sid);
        return;
      }
    }
    v.selectPiece(pieceId);
  }, []);

  const handlePieceDragEnd = useCallback((pageX: number, pageY: number) => {
    const d = draggingRef.current;
    draggingRef.current = null;
    if (mountedRef.current) setLightDrag(null);
    if (!d) return;

    const gs = gridSizeRef.current;
    const finishDrop = (tray: BoardRect | null, board: BoardRect | null) => {
      if (tray) trayRectRef.current = tray;
      if (board) {
        boardRectRef.current = board;
        if (mountedRef.current) setBoardRect(board);
      }

      const v = vmRef.current;
      if (board) {
        const cell = boardCellAtPagePoint(pageX, pageY, board, gs);
        if (cell !== null) {
          v.placePieceById(d.pieceId, cell);
          return;
        }
      }

      if (tray !== null && pagePointInRect(pageX, pageY, tray)) {
        v.returnPieceToTray(d.pieceId);
      }
    };

    const boardNode = boardGridRef.current;
    const trayNode = trayRef.current;

    if (boardNode ?? trayNode) {
      const runMeasure = (
        node: View | null,
        fallback: BoardRect | null,
        done: (r: BoardRect | null) => void
      ) => {
        if (!node) {
          done(fallback);
          return;
        }
        node.measureInWindow((x, y, w, h) => {
          if (!mountedRef.current) return;
          done({ x, y, width: w, height: h });
        });
      };

      runMeasure(boardNode, boardRectRef.current, (board) => {
        runMeasure(trayNode, trayRectRef.current, (tray) => {
          finishDrop(tray, board);
        });
      });
    } else {
      finishDrop(trayRectRef.current, boardRectRef.current);
    }
  }, []);

  if (vm.isLoading || !vm.game) {
    return (
      <GradientBackground>
        <LoadingSpinner text="Generowanie puzzli..." />
      </GradientBackground>
    );
  }

  const gridSize = vm.game.difficulty.gridSize;
  gridSizeRef.current = gridSize;

  const ghostSize =
    boardRect && gridSize > 0 ? Math.min(120, boardRect.width / gridSize + 10) : 80;

  return (
    <GradientBackground>
      <ScrollView
        scrollEnabled={!lightDrag}
        contentContainerStyle={styles.container}
        onScrollEndDrag={() => {
          boardGridRef.current?.measureInWindow((x, y, w, h) => {
            if (!mountedRef.current) return;
            const r = { x, y, width: w, height: h };
            boardRectRef.current = r;
            setBoardRect(r);
          });
          trayRef.current?.measureInWindow((x, y, w, h) => {
            if (!mountedRef.current) return;
            trayRectRef.current = { x, y, width: w, height: h };
          });
        }}
        onMomentumScrollEnd={() => {
          boardGridRef.current?.measureInWindow((x, y, w, h) => {
            if (!mountedRef.current) return;
            const r = { x, y, width: w, height: h };
            boardRectRef.current = r;
            setBoardRect(r);
          });
          trayRef.current?.measureInWindow((x, y, w, h) => {
            if (!mountedRef.current) return;
            trayRectRef.current = { x, y, width: w, height: h };
          });
        }}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.gameName}>{vm.game.name || 'Puzzle Game'}</Text>
            <Text style={styles.gameInfo}>
              {gridSize}x{gridSize} ({vm.totalPieces} kawałków)
            </Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.timerBlock}>
              <Text style={styles.timerLabel}>Czas</Text>
              <Text style={styles.timerValue}>{formatTimeClock(vm.elapsedTime)}</Text>
              {vm.game.timeLimitSeconds && (
                <Text style={styles.timerLimit}>
                  Limit: {formatTimeClock(vm.game.timeLimitSeconds)}
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={vm.pause} style={styles.pauseButton}>
              <Ionicons name="pause" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <AppCard style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Postęp</Text>
            <Text style={styles.progressValue}>
              {vm.placedPieces} / {vm.totalPieces}
            </Text>
          </View>
          <ProgressBar progress={vm.progress} />
        </AppCard>

        <AppCard>
          <Text style={styles.sectionTitle}>Plansza do układania</Text>
          <PuzzleBoard
            ref={boardGridRef}
            gridSize={gridSize}
            pieces={vm.pieces}
            selectedPieceId={vm.selectedPieceId}
            draggingPieceId={lightDrag?.pieceId ?? null}
            onCellTap={vm.tapBoardCell}
            onPieceDragStart={handlePieceDragStart}
            onPieceDragMove={handlePieceDragMove}
            onPieceDragEnd={handlePieceDragEnd}
            onGridMeasured={onGridMeasured}
          />
        </AppCard>

        <AppCard>
          <PieceTray
            ref={trayRef}
            pieces={vm.availablePieces}
            selectedPieceId={vm.selectedPieceId}
            draggingPieceId={lightDrag?.pieceId ?? null}
            onPiecePress={handleTrayPiecePress}
            onPieceDragStart={handlePieceDragStart}
            onPieceDragMove={handlePieceDragMove}
            onPieceDragEnd={handlePieceDragEnd}
            onTrayMeasured={onTrayMeasured}
            onTrayAreaPress={onDropOrClearSelectionPress}
          />
        </AppCard>
      </ScrollView>

      <PauseModal
        visible={vm.showPauseModal}
        timeExpired={vm.timeExpired}
        onResume={vm.resumeGame}
        onReset={vm.resetGame}
        onExit={() => {
          navigation.navigate('Home');
        }}
      />

      <CompleteModal
        visible={vm.showCompleteModal}
        imageUri={vm.game.image.uri}
        elapsedTime={vm.elapsedTime}
        gridSize={gridSize}
        totalPieces={vm.totalPieces}
        onNewGame={() => {
          vm.dismissComplete();
          navigation.replace('GameSettings');
        }}
        onHome={() => {
          vm.dismissComplete();
          navigation.navigate('Home');
        }}
      />

      <ConfettiAnimation active={vm.showCompleteModal} />

      <DragGhostOverlay
        active={lightDrag !== null}
        getDragging={getDragging}
        ghostSize={ghostSize}
      />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    paddingTop: 48,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
    gap: 4,
  },
  gameName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  gameInfo: {
    color: '#9ca3af',
    fontSize: 14,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timerBlock: {
    alignItems: 'flex-end',
  },
  timerLabel: {
    color: '#9ca3af',
    fontSize: 12,
  },
  timerValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  timerLimit: {
    color: '#6b7280',
    fontSize: 11,
  },
  pauseButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#6b7280',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCard: {
    padding: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    color: '#fff',
    fontSize: 14,
  },
  progressValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
});
