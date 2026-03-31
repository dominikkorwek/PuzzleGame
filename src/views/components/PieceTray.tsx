import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PieceItem } from './PieceItem';

interface PieceData {
  id: number;
  imageUri: string;
}

interface PieceTrayProps {
  pieces: PieceData[];
  selectedPieceId: number | null;
  onPiecePress: (pieceId: number) => void;
}

export const PieceTray: React.FC<PieceTrayProps> = ({ pieces, selectedPieceId, onPiecePress }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.header}>Dostępne kawałki ({pieces.length})</Text>
      <View style={styles.grid}>
        {pieces.map((item) => (
          <PieceItem
            key={item.id}
            piece={item}
            isSelected={selectedPieceId === item.id}
            onPress={() => onPiecePress(item.id)}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    paddingBottom: 16,
  },
});
