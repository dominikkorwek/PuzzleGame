import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

export interface DragGhostSnapshot {
  pieceId: number;
  imageUri: string;
  pageX: number;
  pageY: number;
}

interface DragGhostOverlayProps {
  active: boolean;
  getDragging: () => DragGhostSnapshot | null;
  ghostSize: number;
  /** Inkrementowany przy każdym dragu — unikalny key dla Image (cache / stara bitmapa). */
  ghostSessionKey: number;
}

/**
 * Pozycja ducha tylko przez Animated + rAF — bez setState w rodzicu przy każdym ruchu palca (unik OOM / crashów).
 */
export const DragGhostOverlay: React.FC<DragGhostOverlayProps> = ({
  active,
  getDragging,
  ghostSize,
  ghostSessionKey,
}) => {
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const rafRef = useRef<number | null>(null);

  /** useEffect kończy się po pierwszym rysowaniu — stare tx/ty z poprzedniego dragu przez 1+ klatek pokazywały poprzedni klocek w miejscu zrzutu. */
  const stopRaf = () => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useLayoutEffect(() => {
    if (!active) {
      stopRaf();
      return;
    }
    const half = ghostSize / 2;
    const d0 = getDragging();
    if (d0) {
      tx.setValue(d0.pageX - half);
      ty.setValue(d0.pageY - half);
    }
  }, [active, getDragging, ghostSize, tx, ty]);

  useEffect(() => {
    if (!active) {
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

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      stopRaf();
    };
  }, [active, getDragging, ghostSize, tx, ty]);

  if (!active) return null;

  const snap = getDragging();
  if (!snap) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.Image
        key={ghostSessionKey}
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
