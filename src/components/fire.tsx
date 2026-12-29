import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { motion } from '@/theme';

import { Flame } from './art';

const FLAMES = [0.92, 1.25, 0.8, 1.4, 0.85, 1.2, 0.95];
const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  x: ((i * 37) % 100) / 100,
  delay: ((i * 53) % 100) / 100 / 2.2,
  size: 18 + ((i * 29) % 26),
  sway: i % 2 ? 26 : -26,
}));

/** 95% or better: flames leap from the bottom of its parent and embers float up. Never takes touches. */
export function FireCelebration() {
  const { width, height } = useWindowDimensions();
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(1, { duration: motion.celebrate, easing: Easing.linear }));
  }, [t]);

  return (
    <View pointerEvents="none" style={styles.fill}>
      {EMBERS.map((e, i) => <Ember key={i} t={t} {...e} width={width} height={height} />)}
      {FLAMES.map((scale, i) => (
        <BigFlame key={i} t={t} index={i} size={(width / 5) * scale} left={((i + 0.5) * width) / FLAMES.length} />
      ))}
    </View>
  );
}

function BigFlame({ t, index, size, left }: { t: SharedValue<number>; index: number; size: number; left: number }) {
  const style = useAnimatedStyle(() => {
    const start = Math.abs(index - 3) * 0.03;
    const rise = interpolate(t.get(), [start, start + 0.1, start + 0.15, start + 0.2, 0.8, 1], [1.2, -0.25, 0.08, 0, 0, 1.3], Extrapolation.CLAMP);
    const flicker = Math.sin(t.get() * 60 + index * 2);
    return { transform: [{ translateY: rise * size * 1.2 }, { scaleY: 1.15 + flicker * 0.13 }, { scaleX: 1 - flicker * 0.06 }] };
  });
  return <Animated.View style={[styles.flame, { left: left - size / 2 }, style]}><Flame size={size} /></Animated.View>;
}

function Ember({ t, x, delay, size, sway, width, height }: { t: SharedValue<number>; x: number; delay: number; size: number; sway: number; width: number; height: number }) {
  const style = useAnimatedStyle(() => {
    const p = interpolate(t.get(), [delay, delay + 0.5], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: interpolate(p, [0, 0.1, 0.7, 1], [0, 1, 1, 0]),
      transform: [{ translateY: -p * height * 0.85 }, { translateX: Math.sin(p * 9) * sway }, { scale: 1 - p * 0.5 }],
    };
  });
  return <Animated.View style={[styles.flame, { left: x * width - size / 2 }, style]}><Flame size={size} /></Animated.View>;
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  flame: { position: 'absolute', bottom: -6, transformOrigin: 'bottom' },
});
