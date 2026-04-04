import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

export interface DragGhostSnapshot {
  imageUri: string;
  pageX: number;
  pageY: number;
}

interface DragGhostOverlayProps {
  active: boolean;
  getDragging: () => DragGhostSnapshot | null;
  ghostSize: number;
}

/**
 * Pozycja ducha tylko przez Animated + rAF — bez setState w rodzicu przy każdym ruchu palca (unik OOM / crashów).
 */
export const DragGhostOverlay: React.FC<DragGhostOverlayProps> = ({
  active,
  getDragging,
  ghostSize,
}) => {
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const half = ghostSize / 2;
    const tick = () => {
      const d = getDragging();
      if (!d) {
        rafRef.current = null;
        return;
      }
      tx.setValue(d.pageX - half);
      ty.setValue(d.pageY - half);
      rafRef.current = requestAnimationFrame(tick);
    };

    const d0 = getDragging();
    if (d0) {
      tx.setValue(d0.pageX - half);
      ty.setValue(d0.pageY - half);
    }
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [active, getDragging, ghostSize]);

  if (!active) return null;

  const snap = getDragging();
  if (!snap) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.Image
        source={{ uri: snap.imageUri }}
        style={[
          styles.ghost,
          {
            width: ghostSize,
            height: ghostSize,
            transform: [{ translateX: tx }, { translateY: ty }],
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2000,
    elevation: 2000,
  },
  ghost: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#a855f7',
    backgroundColor: '#1f2937',
  },
});
