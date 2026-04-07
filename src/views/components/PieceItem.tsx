import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Image, PanResponder, StyleSheet, View } from 'react-native';

/** Siatka tacki — ta sama szerokość/margines co placeholder „pustej” tacki w PieceTray */
export const TRAY_PIECE_WIDTH_PCT = '23%';
export const TRAY_PIECE_MARGIN_PCT = '1%';

const LONG_PRESS_MS = 380;
const MOVE_CANCEL_PX = 12;
const TAP_TIME_MS = 420;
const TAP_MOVE_PX_TRAY = 36;

interface PieceItemProps {
  variant?: 'tray' | 'board';
  piece: { id: number; imageUri: string };
  isSelected: boolean;
  isDragSource: boolean;
  onPress: () => void;
  onDragStart: (pieceId: number, pageX: number, pageY: number) => void;
  onDragMove: (pageX: number, pageY: number) => void;
  onDragEnd: (pageX: number, pageY: number) => void;
}

const PieceItemInner: React.FC<PieceItemProps> = ({
  variant = 'tray',
  piece,
  isSelected,
  isDragSource,
  onPress,
  onDragStart,
  onDragMove,
  onDragEnd,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragActivated = useRef(false);
  const pressStartTime = useRef(0);
  const startPage = useRef({ x: 0, y: 0 });
  const lastPage = useRef({ x: 0, y: 0 });
  /** Zapobiega podwójnemu onPress (Release + Terminate) — wtedy toggle zaznaczenia 2× i „dwa wybrane”. */
  const pressAlreadyHandled = useRef(false);

  const onDragStartRef = useRef(onDragStart);
  const onDragMoveRef = useRef(onDragMove);
  const onDragEndRef = useRef(onDragEnd);
  const onPressRef = useRef(onPress);
  onDragStartRef.current = onDragStart;
  onDragMoveRef.current = onDragMove;
  onDragEndRef.current = onDragEnd;
  onPressRef.current = onPress;

  useEffect(() => {
    if (variant === 'board') {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: isSelected ? 1.05 : 1,
      useNativeDriver: true,
    }).start();
  }, [isSelected, scale, variant]);

  const clearLongPressTimer = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const tapMovePx = variant === 'board' ? 22 : TAP_MOVE_PX_TRAY;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          pressAlreadyHandled.current = false;
          pressStartTime.current = Date.now();
          const { pageX, pageY } = e.nativeEvent;
          startPage.current = { x: pageX, y: pageY };
          lastPage.current = { x: pageX, y: pageY };
          dragActivated.current = false;
          clearLongPressTimer();
          longPressTimer.current = setTimeout(() => {
            longPressTimer.current = null;
            dragActivated.current = true;
            onDragStartRef.current(piece.id, startPage.current.x, startPage.current.y);
          }, LONG_PRESS_MS);
        },
        onPanResponderMove: (e) => {
          const { pageX, pageY } = e.nativeEvent;
          lastPage.current = { x: pageX, y: pageY };
          if (!dragActivated.current) {
            const dx = pageX - startPage.current.x;
            const dy = pageY - startPage.current.y;
            if (dx * dx + dy * dy > MOVE_CANCEL_PX * MOVE_CANCEL_PX) {
              clearLongPressTimer();
            }
            return;
          }
          onDragMoveRef.current(pageX, pageY);
        },
        onPanResponderRelease: (e) => {
          clearLongPressTimer();
          const { pageX, pageY } = e.nativeEvent;
          if (dragActivated.current) {
            const px = Number.isFinite(pageX) ? pageX : lastPage.current.x;
            const py = Number.isFinite(pageY) ? pageY : lastPage.current.y;
            onDragEndRef.current(px, py);
            dragActivated.current = false;
            return;
          }
          const elapsed = Date.now() - pressStartTime.current;
          const dx = pageX - startPage.current.x;
          const dy = pageY - startPage.current.y;
          if (
            elapsed < TAP_TIME_MS &&
            dx * dx + dy * dy < tapMovePx * tapMovePx &&
            !pressAlreadyHandled.current
          ) {
            pressAlreadyHandled.current = true;
            onPressRef.current();
          }
        },
        onPanResponderTerminate: () => {
          clearLongPressTimer();
          if (dragActivated.current) {
            onDragEndRef.current(lastPage.current.x, lastPage.current.y);
            dragActivated.current = false;
            return;
          }
          const elapsed = Date.now() - pressStartTime.current;
          const dx = lastPage.current.x - startPage.current.x;
          const dy = lastPage.current.y - startPage.current.y;
          if (
            elapsed < TAP_TIME_MS &&
            dx * dx + dy * dy < tapMovePx * tapMovePx &&
            !pressAlreadyHandled.current
          ) {
            pressAlreadyHandled.current = true;
            onPressRef.current();
          }
        },
      }),
    [piece.id, tapMovePx]
  );

  const wrapperStyle = variant === 'board' ? styles.wrapperBoard : styles.wrapperTray;

  return (
    <Animated.View style={[wrapperStyle, { transform: [{ scale }] }]}>
      <View
        {...panResponder.panHandlers}
        style={[
          styles.container,
          isSelected ? styles.selected : styles.unselected,
          isDragSource && styles.draggingSource,
        ]}
      >
        <Image
          source={{ uri: piece.imageUri }}
          style={styles.image}
          resizeMode="contain"
        />
      </View>
    </Animated.View>
  );
};

export const PieceItem = memo(PieceItemInner);

const styles = StyleSheet.create({
  wrapperTray: {
    width: TRAY_PIECE_WIDTH_PCT,
    margin: TRAY_PIECE_MARGIN_PCT,
  },
  wrapperBoard: {
    flex: 1,
    width: '100%',
    alignSelf: 'stretch',
  },
  container: {
    aspectRatio: 1,
    borderRadius: 4,
    overflow: 'hidden',
  },
  selected: {
    borderWidth: 2,
    borderColor: '#a855f7',
  },
  unselected: {
    borderWidth: 1,
    borderColor: '#4b5563',
  },
  draggingSource: {
    opacity: 0.35,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
