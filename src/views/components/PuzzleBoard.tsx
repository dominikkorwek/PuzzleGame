import React, { useCallback, forwardRef, memo, useRef } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { BoardRect } from '../../utils/boardGeometry';
import { BoardSlot } from './BoardSlot';

interface PieceData {
  id: number;
  imageUri: string;
  correctPosition: number;
  currentPosition: number | null;
}

interface PuzzleBoardProps {
  gridSize: number;
  pieces: PieceData[];
  selectedPieceId: number | null;
  draggingPieceId: number | null;
  /** Komórka pod palcem podczas przeciągania (page coordinates → plansza) */
  dropHoverPosition?: number | null;
  onCellTap: (position: number) => void;
  onPieceDragStart: (pieceId: number, pageX: number, pageY: number) => void;
  onPieceDragMove: (pageX: number, pageY: number) => void;
  onPieceDragEnd: (pageX: number, pageY: number) => void;
  onGridMeasured?: (rect: BoardRect) => void;
}

function assignForwardedRef<T>(ref: React.ForwardedRef<T>, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

const PuzzleBoardInner = forwardRef<View, PuzzleBoardProps>(function PuzzleBoard(
  {
    gridSize,
    pieces,
    selectedPieceId,
    draggingPieceId,
    dropHoverPosition = null,
    onCellTap,
    onPieceDragStart,
    onPieceDragMove,
    onPieceDragEnd,
    onGridMeasured,
  },
  ref
) {
  const gridRef = useRef<View>(null);
  const totalSlots = gridSize * gridSize;
  const slotWidthPercent = `${100 / gridSize}%` as const;

  const setGridRef = useCallback(
    (node: View | null) => {
      gridRef.current = node;
      assignForwardedRef(ref, node);
    },
    [ref]
  );

  const measureGrid = useCallback(() => {
    if (!onGridMeasured) return;
    gridRef.current?.measureInWindow((x, y, width, height) => {
      onGridMeasured({ x, y, width, height });
    });
  }, [onGridMeasured]);

  const onGridLayout = useCallback(
    (_e: LayoutChangeEvent) => {
      requestAnimationFrame(measureGrid);
    },
    [measureGrid]
  );

  return (
    <View style={styles.container}>
      <View ref={setGridRef} style={styles.grid} onLayout={onGridLayout}>
        {Array.from({ length: totalSlots }, (_, i) => {
          const piece = pieces.find((p) => p.currentPosition === i) ?? null;
          return (
            <View key={i} style={{ width: slotWidthPercent, padding: 1 }}>
              <BoardSlot
                position={i}
                piece={piece}
                selectedPieceId={selectedPieceId}
                draggingPieceId={draggingPieceId}
                dropHoverPosition={dropHoverPosition}
                onCellTap={onCellTap}
                onPieceDragStart={onPieceDragStart}
                onPieceDragMove={onPieceDragMove}
                onPieceDragEnd={onPieceDragEnd}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
});

export const PuzzleBoard = memo(PuzzleBoardInner);

const styles = StyleSheet.create({
  container: {
    aspectRatio: 1,
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 8,
  },
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
