import React, { forwardRef, memo, useCallback, useRef } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { BoardRect } from '../../utils/boardGeometry';
import { PieceItem, TRAY_PIECE_MARGIN_PCT, TRAY_PIECE_WIDTH_PCT } from './PieceItem';

interface PieceData {
  id: number;
  imageUri: string;
}

interface PieceTrayProps {
  pieces: PieceData[];
  selectedPieceId: number | null;
  draggingPieceId: number | null;
  onPiecePress: (pieceId: number) => void;
  onPieceDragStart: (pieceId: number, pageX: number, pageY: number) => void;
  onPieceDragMove: (pageX: number, pageY: number) => void;
  onPieceDragEnd: (pageX: number, pageY: number) => void;
  onTrayMeasured?: (rect: BoardRect) => void;
  /** Tap w tło sekcji (nagłówek, luki, pasek pod siatką) — nie zabiera gestów z PieceItem. */
  onTrayAreaPress?: () => void;
}

function assignForwardedRef<T>(ref: React.ForwardedRef<T>, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

const PieceTrayInner = forwardRef<View, PieceTrayProps>(function PieceTray(
  {
    pieces,
    selectedPieceId,
    draggingPieceId,
    onPiecePress,
    onPieceDragStart,
    onPieceDragMove,
    onPieceDragEnd,
    onTrayMeasured,
    onTrayAreaPress,
  },
  ref
) {
  const trayRef = useRef<View>(null);

  const setTrayRef = useCallback(
    (node: View | null) => {
      trayRef.current = node;
      assignForwardedRef(ref, node);
    },
    [ref]
  );

  const measureTray = useCallback(() => {
    if (!onTrayMeasured) return;
    trayRef.current?.measureInWindow((x, y, width, height) => {
      onTrayMeasured({ x, y, width, height });
    });
  }, [onTrayMeasured]);

  const onTrayLayout = useCallback(
    (_e: LayoutChangeEvent) => {
      requestAnimationFrame(measureTray);
    },
    [measureTray]
  );

  return (
    <View ref={setTrayRef} style={styles.container} onLayout={onTrayLayout}>
      <Pressable style={styles.pressableColumn} onPress={() => onTrayAreaPress?.()}>
        <Text style={styles.header}>Dostępne kawałki ({pieces.length})</Text>
        <View style={styles.grid}>
          {pieces.length === 0 ? (
            <View
              style={styles.emptyTrayOuter}
              accessibilityLabel="Obszar dostępnych kawałków"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <View style={styles.emptyTrayInner} />
            </View>
          ) : (
            pieces.map((item) => (
              <PieceItem
                key={item.id}
                piece={item}
                isSelected={selectedPieceId === item.id}
                isDragSource={draggingPieceId === item.id}
                onPress={() => onPiecePress(item.id)}
                onDragStart={onPieceDragStart}
                onDragMove={onPieceDragMove}
                onDragEnd={onPieceDragEnd}
              />
            ))
          )}
        </View>
      </Pressable>
    </View>
  );
});

export const PieceTray = memo(PieceTrayInner);

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  pressableColumn: {
    width: '100%',
    maxWidth: '100%',
  },
  header: {
    color: '#d1d5db',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    alignContent: 'flex-start',
    paddingBottom: 16,
  },
  /** Jak PieceItem: wrapperTray + wewnętrzny kwadrat z obramowaniem (tu przezroczystym) — ten sam box model */
  emptyTrayOuter: {
    width: TRAY_PIECE_WIDTH_PCT,
    margin: TRAY_PIECE_MARGIN_PCT,
    alignSelf: 'flex-start',
  },
  emptyTrayInner: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
