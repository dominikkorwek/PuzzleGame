import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface PieceData {
  id: number;
  imageUri: string;
  correctPosition: number;
  currentPosition: number | null;
}

interface BoardSlotProps {
  position: number;
  piece: PieceData | null;
  isSelected: boolean;
  onPress: () => void;
  showCorrectPosition?: boolean;
}

export const BoardSlot: React.FC<BoardSlotProps> = ({ position, piece, isSelected, onPress, showCorrectPosition = false }) => {
  const isCorrect = piece !== null && piece.correctPosition === position;

  const slotStyle = piece
    ? [styles.slot, { borderColor: (isCorrect && showCorrectPosition) ? '#22c55e' : '#a855f7', borderStyle: 'solid' as const }]
    : isSelected
      ? [styles.slot, styles.slotSelectedEmpty]
      : [styles.slot, styles.slotEmpty];

  return (
    <TouchableOpacity style={slotStyle} onPress={onPress} activeOpacity={0.7}>
      {piece ? (
        <Image source={{ uri: piece.imageUri }} style={styles.image} />
      ) : isSelected ? (
        <Text style={styles.plusText}>+</Text>
      ) : null}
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
  image: {
    width: '100%',
    height: '100%',
  },
  plusText: {
    color: '#a855f7',
    fontSize: 24,
    fontWeight: '700',
  },
});
