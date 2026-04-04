import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';

const PARTICLE_COUNT = 30;
const COLORS = ['#a855f7', '#ec4899', '#eab308', '#22c55e', '#3b82f6'];
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ConfettiAnimationProps {
  active: boolean;
}

interface ParticleConfig {
  startX: number;
  driftX: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  isCircle: boolean;
  /** Stopnie obrotu (tylko dodatnie — ujemne + zła interpolacja potrafią wywalić warstwę natywną). */
  rotationDeg: number;
}

const Particle: React.FC<{ config: ParticleConfig; active: boolean }> = ({ config, active }) => {
  const translateY = useRef(new Animated.Value(-20)).current;
  const translateX = useRef(new Animated.Value(config.startX)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (active) {
      translateY.setValue(-20);
      translateX.setValue(config.startX);
      rotate.setValue(0);
      opacity.setValue(0);

      const fadeIn = Animated.timing(opacity, {
        toValue: 1,
        duration: 100,
        delay: config.delay,
        useNativeDriver: true,
      });
      const fall = Animated.timing(translateY, {
        toValue: SCREEN_HEIGHT + 50,
        duration: config.duration,
        delay: config.delay,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      });
      const drift = Animated.timing(translateX, {
        toValue: config.startX + config.driftX,
        duration: config.duration,
        delay: config.delay,
        useNativeDriver: true,
      });
      const spin = Animated.timing(rotate, {
        toValue: config.rotationDeg,
        duration: config.duration,
        delay: config.delay,
        useNativeDriver: true,
      });
      const fadeOut = Animated.timing(opacity, {
        toValue: 0,
        duration: config.duration * 0.3,
        delay: config.delay + config.duration * 0.7,
        useNativeDriver: true,
      });

      Animated.parallel([fadeIn, fall, drift, spin, fadeOut]).start();
    } else {
      translateY.setValue(-20);
      translateX.setValue(config.startX);
      rotate.setValue(0);
      opacity.setValue(0);
    }
  }, [active]);

  const maxRot = Math.max(1, config.rotationDeg);
  const rotateInterpolation = rotate.interpolate({
    inputRange: [0, maxRot],
    outputRange: ['0deg', `${maxRot}deg`],
  });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: config.size,
        height: config.size,
        backgroundColor: config.color,
        borderRadius: config.isCircle ? config.size / 2 : 2,
        transform: [
          { translateX },
          { translateY },
          { rotate: rotateInterpolation },
        ],
        opacity,
      }}
    />
  );
};

export const ConfettiAnimation: React.FC<ConfettiAnimationProps> = ({ active }) => {
  const particles = useMemo<ParticleConfig[]>(
    () =>
      Array.from({ length: PARTICLE_COUNT }, () => ({
        startX: Math.random() * SCREEN_WIDTH,
        driftX: (Math.random() - 0.5) * 120,
        delay: Math.random() * 800,
        duration: 2000 + Math.random() * 1500,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 6 + Math.random() * 8,
        isCircle: Math.random() > 0.5,
        rotationDeg: 180 + Math.random() * 540,
      })),
    [],
  );

  if (!active) return null;

  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="none">
      {particles.map((config, i) => (
        <Particle key={i} config={config} active={active} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    zIndex: 999,
  },
});
