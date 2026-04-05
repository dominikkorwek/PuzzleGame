import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  onCellTap: (position: number) => void;
  onPieceDragStart: (pieceId: number, pageX: number, pageY: number) => void;
  onPieceDragMove: (pageX: number, pageY: number) => void;
  onPieceDragEnd: (pageX: number, pageY: number) => void;
  showCorrectPosition?: boolean;
}

export const BoardSlot: React.FC<BoardSlotProps> = ({
  position,
  piece,
  selectedPieceId,
  draggingPieceId,
  onCellTap,
  onPieceDragStart,
  onPieceDragMove,
  onPieceDragEnd,
  showCorrectPosition = false,
}) => {
  const isCorrect = piece !== null && piece.correctPosition === position;
  const emptyShowsTarget = selectedPieceId !== null || draggingPieceId !== null;
  const pieceIsSelected = piece !== null && selectedPieceId === piece.id;

  const slotStyle = piece
    ? [
        styles.slot,
        {
          borderColor: isCorrect && showCorrectPosition ? '#22c55e' : '#a855f7',
          borderStyle: 'solid' as const,
        },
      ]
    : emptyShowsTarget
      ? [styles.slot, styles.slotSelectedEmpty]
      : [styles.slot, styles.slotEmpty];

  if (piece) {
    return (
      <View style={slotStyle}>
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
      </View>
    );
  }

  return (
    <TouchableOpacity style={slotStyle} onPress={() => onCellTap(position)} activeOpacity={0.7}>
      {emptyShowsTarget ? <Text style={styles.plusText}>+</Text> : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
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
    backgroundColor: 'rgba(126, 34, 206, 0.3)',
  },
  plusText: {
    color: '#a855f7',
    fontSize: 24,
    fontWeight: '700',
  },
});

