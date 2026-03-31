import React from 'react';
import { DimensionValue, View, StyleSheet } from 'react-native';

interface GridOverlayProps {
  gridSize: number;
}

export const GridOverlay: React.FC<GridOverlayProps> = ({ gridSize }) => {
  const lines: React.ReactNode[] = [];

  for (let i = 1; i < gridSize; i++) {
    const position: DimensionValue = `${(i / gridSize) * 100}%`;

    lines.push(
      <View
        key={`h-${i}`}
        style={[styles.line, { top: position, width: '100%' as DimensionValue, height: 1 }]}
      />,
      <View
        key={`v-${i}`}
        style={[styles.line, { left: position, height: '100%' as DimensionValue, width: 1 }]}
      />,
    );
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {lines}
    </View>
  );
};

const styles = StyleSheet.create({
  line: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
});
