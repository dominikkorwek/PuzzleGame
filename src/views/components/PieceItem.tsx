import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, TouchableOpacity } from 'react-native';

interface PieceItemProps {
  piece: { id: number; imageUri: string };
  isSelected: boolean;
  onPress: () => void;
}

export const PieceItem: React.FC<PieceItemProps> = ({ piece, isSelected, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: isSelected ? 1.05 : 1,
      useNativeDriver: true,
    }).start();
  }, [isSelected]);

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ scale }] }]}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        style={[
          styles.container,
          isSelected ? styles.selected : styles.unselected,
        ]}
      >
        <Image source={{ uri: piece.imageUri }} style={styles.image} />
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '23%',
    margin: '1%',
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
  image: {
    width: '100%',
    height: '100%',
  },
});
