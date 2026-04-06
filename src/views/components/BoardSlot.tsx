import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PieceItem } from './PieceItem';

interface PieceData {
  id: number;
  imageUri: string;
  correctPosition: number;
  currentPosition: number | null;
}

interface BoardSlotProps {
  position: number;
  piece: PieceData | null;
  selectedPieceId: number | null;
  draggingPieceId: number | null;
  dropHoverPosition?: number | null;
  onCellTap: (position: number) => void;
  onPieceDragStart: (pieceId: number, pageX: number, pageY: number) => void;
  onPieceDragMove: (pageX: number, pageY: number) => void;
  onPieceDragEnd: (pageX: number, pageY: number) => void;
  showCorrectPosition?: boolean;
}

/** Tylko puls opacity nakładki — bez scale na całym slocie (transform z native driver potrafił „zostawać” i powiększać kafelki). */
const PULSE_MIN = 0.42;
const PULSE_MAX = 0.92;
const PULSE_MS = 480;

export const BoardSlot: React.FC<BoardSlotProps> = ({
  position,
  piece,
  selectedPieceId,
  draggingPieceId,
  dropHoverPosition = null,
  onCellTap,
  onPieceDragStart,
  onPieceDragMove,
  onPieceDragEnd,
  showCorrectPosition = false,
}) => {
  const pulseOpacity = useRef(new Animated.Value(PULSE_MAX)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  const isCorrect = piece !== null && piece.correctPosition === position;
  const isDragging = draggingPieceId !== null;
  const isDropHoverHere = dropHoverPosition !== null && dropHoverPosition === position;
  const emptyTapTargets = selectedPieceId !== null && !isDragging;
  const pieceIsSelected = piece !== null && selectedPieceId === piece.id;
  const dropHighlightActive = isDropHoverHere && isDragging;

  useEffect(() => {
    pulseLoopRef.current?.stop();
    pulseLoopRef.current = null;

    if (!dropHighlightActive) {
      pulseOpacity.setValue(PULSE_MAX);
      return;
    }

    pulseOpacity.setValue(PULSE_MIN);
    Animated.timing(pulseOpacity, {
      toValue: PULSE_MAX,
      duration: 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseOpacity, {
          toValue: PULSE_MIN,
          duration: PULSE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: PULSE_MAX,
          duration: PULSE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoopRef.current = loop;
    loop.start();

    return () => {
      pulseLoopRef.current?.stop();
      pulseLoopRef.current = null;
      pulseOpacity.setValue(PULSE_MAX);
    };
  }, [dropHighlightActive, pulseOpacity]);

  const pieceSlotStyle = piece
    ? [
        styles.slot,
        {
          borderColor: isCorrect && showCorrectPosition ? '#22c55e' : '#a855f7',
          borderStyle: 'solid' as const,
        },
        isDropHoverHere && isDragging ? styles.slotDropHoverRing : null,
      ]
    : null;

  const emptySlotStyle = piece
    ? null
    : isDropHoverHere && isDragging
      ? [styles.slot, styles.slotDropHoverBase]
      : emptyTapTargets
        ? [styles.slot, styles.slotSelectedEmpty]
        : [styles.slot, styles.slotEmpty];

  const hoverGlow = dropHighlightActive ? (
    <Animated.View
      style={[styles.dropGlowFill, { opacity: pulseOpacity }]}
      pointerEvents="none"
    />
  ) : null;

  if (piece) {
    return (
      <View style={styles.cellWrap} pointerEvents="box-none">
        <View style={pieceSlotStyle}>
          <PieceItem
            variant="board"
            piece={piece}
            isSelected={pieceIsSelected}
            isDragSource={draggingPieceId === piece.id}
            onPress={() => onCellTap(position)}
            onDragStart={onPieceDragStart}
            onDragMove={onPieceDragMove}
            onDragEnd={onPieceDragEnd}
          />
          {hoverGlow}
        </View>
      </View>
    );
  }

  const showPlus = emptyTapTargets || (isDragging && isDropHoverHere);

  return (
    <View style={styles.cellWrap} pointerEvents="box-none">
      <TouchableOpacity style={emptySlotStyle} onPress={() => onCellTap(position)} activeOpacity={0.7}>
        {hoverGlow}
        {showPlus ? <Text style={styles.plusText}>+</Text> : null}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  cellWrap: {
    width: '100%',
  },
  slot: {
    aspectRatio: 1,
    borderWidth: 2,
    borderRadius: 4,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotEmpty: {
    borderColor: '#4b5563',
    borderStyle: 'dashed',
    backgroundColor: '#111827',
  },
  slotSelectedEmpty: {
    borderColor: '#a855f7',
    borderStyle: 'solid',
    backgroundColor: 'rgba(126, 34, 206, 0.5)',
  },
  /** Puste pole — baza pod pulsującą nakładką (bez ciężkiego fill w tle, żeby nie dublować z glow) */
  slotDropHoverBase: {
    borderColor: '#c084fc',
    borderStyle: 'solid',
    backgroundColor: '#111827',
  },
  /** Ten sam borderWidth co `slot` (2) — grubsza obwódka zmieniała rozmiar komórki i wyglądała jak „powiększony” kafelek. */
  slotDropHoverRing: {
    borderColor: '#c084fc',
    borderWidth: 2,
  },
  dropGlowFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(139, 92, 246, 0.92)',
    borderRadius: 2,
  },
  plusText: {
    color: '#a855f7',
    fontSize: 24,
    fontWeight: '700',
    zIndex: 1,
  },
});
