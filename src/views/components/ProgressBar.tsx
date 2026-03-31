import React, { useEffect, useRef } from 'react';
import { Animated, LayoutChangeEvent, View, StyleSheet } from 'react-native';

interface ProgressBarProps {
  progress: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ progress }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;
  const containerWidth = useRef(0);
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  const onLayout = (event: LayoutChangeEvent) => {
    containerWidth.current = event.nativeEvent.layout.width;
    widthAnim.setValue((containerWidth.current * clampedProgress) / 100);
  };

  useEffect(() => {
    if (containerWidth.current > 0) {
      Animated.timing(widthAnim, {
        toValue: (containerWidth.current * clampedProgress) / 100,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  }, [clampedProgress]);

  return (
    <View style={styles.container} onLayout={onLayout}>
      <Animated.View style={[styles.bar, { width: widthAnim }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#374151',
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#a855f7',
  },
});
