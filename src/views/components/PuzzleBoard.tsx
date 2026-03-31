import React from 'react';
import { StyleSheet, View } from 'react-native';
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
  onSlotPress: (position: number) => void;
}

export const PuzzleBoard: React.FC<PuzzleBoardProps> = ({
  gridSize,
  pieces,
  selectedPieceId,
  onSlotPress,
}) => {
  const totalSlots = gridSize * gridSize;
  const slotWidthPercent = `${100 / gridSize}%` as const;

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {Array.from({ length: totalSlots }, (_, i) => {
          const piece = pieces.find((p) => p.currentPosition === i) ?? null;
          return (
            <View key={i} style={{ width: slotWidthPercent, padding: 1 }}>
              <BoardSlot
                position={i}
                piece={piece}
                isSelected={selectedPieceId !== null}
                onPress={() => onSlotPress(i)}
              />
            </View>
          );
        })}
      </View>
    </View>
  );
};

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
