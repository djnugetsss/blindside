import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Sport } from '@/game/types';
import { colors, motion, radius } from '@/theme';

import { Backboard, Basketball, Burst, Flame, Football, Glove, Goalpost, Net, Rim } from './art';

const STAGE = 300;

/** The show for any $4+ draft. It depends on price only, so it says nothing about quality. */
export function Scene({ sport, width, height, onDone }: { sport: Sport; width: number; height: number; onDone: () => void }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.set(withTiming(1, { duration: motion.scene, easing: Easing.linear }, (finished) => {
      'worklet';
      if (finished) scheduleOnRN(onDone);
    }));
  }, [t, onDone]);

  const backdrop = useAnimatedStyle(() => ({
    opacity: at(t.get(), [0, 0.1, 0.92, 1], [0, 1, 1, 0]),
    transform: [{ scale: at(t.get(), [0, 0.16, 0.22], [0.7, 1.03, 1]) }],
  }));
  const stage = useAnimatedStyle(() => ({ opacity: at(t.get(), [0, 0.08, 0.92, 1], [0, 1, 1, 0]) }));
  const scale = Math.min(width / STAGE, height / STAGE);

  return (
    <View pointerEvents="none" style={styles.fill}>
      <Animated.View style={[styles.backdrop, backdrop]} />
      <Animated.View style={[styles.center, stage]}>
        <View style={{ width: STAGE, height: STAGE, transform: [{ scale }] }}>
          {sport === 'nba' ? <Dunk t={t} /> : <FieldGoal t={t} />}
        </View>
      </Animated.View>
    </View>
  );
}

function at(t: number, input: number[], output: number[]) {
  'worklet';
  return interpolate(t, input, output, Extrapolation.CLAMP);
}

type Clock = { t: SharedValue<number> };

function Dunk({ t }: Clock) {
  // The glove and ball rise from the lower left, hang, slam, then the ball drops and squashes.
  const ball = useAnimatedStyle(() => {
    const v = t.get();
    const squash = at(v, [0.3, 0.4, 0.5, 0.57, 0.62, 0.8, 0.84, 0.92], [1, 0.9, 1.15, 0.78, 1.12, 1.12, 0.68, 1]);
    return {
      transform: [
        { translateX: at(v, [0, 0.2, 0.36], [-130, -60, 0]) },
        { translateY: at(v, [0, 0.2, 0.36, 0.48, 0.57, 0.62, 0.82, 0.92], [170, 10, -52, -58, 62, 74, 172, 150]) },
        { scaleX: 2 - squash },
        { scaleY: squash },
      ],
    };
  });
  const fire = useAnimatedStyle(() => {
    const v = t.get();
    return {
      transform: [
        { rotate: `${at(v, [0, 0.36, 0.44], [55, 20, 0])}deg` },
        { scaleY: at(v, [0, 0.36, 0.5, 0.57, 0.82], [1.1, 0.8, 1.35, 1.1, 0.9]) + 0.1 * Math.sin(v * 70) },
      ],
    };
  });
  const glove = useAnimatedStyle(() => {
    const v = t.get();
    return {
      transform: [
        { translateX: at(v, [0, 0.2, 0.36], [-130, -60, 0]) },
        { translateY: at(v, [0, 0.2, 0.36, 0.48, 0.57, 0.64, 0.72, 0.8, 0.9], [170, 10, -52, -58, 40, 26, 40, 32, 36]) },
      ],
    };
  });
  const hoop = useAnimatedStyle(() => ({
    transform: [
      { translateY: at(t.get(), [0.55, 0.6, 0.67, 0.74, 0.82], [0, 16, -8, 5, 0]) },
      { rotate: `${at(t.get(), [0.55, 0.6, 0.67, 0.74, 0.82], [0, 3, -2, 1, 0])}deg` },
    ],
  }));
  const net = useAnimatedStyle(() => ({
    transform: [{ scaleY: at(t.get(), [0.55, 0.64, 0.74, 0.84], [1, 1.5, 0.8, 1]) }],
  }));

  return (
    <>
      <Animated.View style={[styles.layer, hoop]}>
        <View style={{ position: 'absolute', left: 50, top: 30 }}><Backboard size={200} /></View>
      </Animated.View>
      <Impact t={t} start={0.55} x={150} y={150} />
      <Animated.View style={[styles.ball, ball]}>
        <Animated.View style={[styles.trail, fire]}><Flame size={104} /></Animated.View>
        <Basketball size={84} />
      </Animated.View>
      <Animated.View style={[styles.layer, hoop]}>
        <Animated.View style={[{ position: 'absolute', left: 105, top: 150, transformOrigin: 'top' }, net]}><Net size={90} /></Animated.View>
        <View style={{ position: 'absolute', left: 98, top: 143 }}><Rim size={104} /></View>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 105, top: -30 - 90 * 2.4 }, glove]}><Glove size={90} /></Animated.View>
    </>
  );
}

function FieldGoal({ t }: Clock) {
  // End over end from the foreground, shrinking into the distance between the posts.
  const ball = useAnimatedStyle(() => {
    const v = t.get();
    return {
      opacity: at(v, [0.8, 0.88], [1, 0]),
      transform: [
        { translateX: at(v, [0, 0.35, 0.6], [-70, -30, 0]) },
        { translateY: at(v, [0, 0.12, 0.45, 0.6, 0.86], [176, 150, -28, -64, -46]) },
        { scale: at(v, [0, 0.08, 0.14, 0.6, 0.86], [1.5, 1.25, 1.6, 0.62, 0.34]) },
      ],
    };
  });
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.get() * 1500}deg` }] }));
  const fire = useAnimatedStyle(() => {
    const v = t.get();
    return {
      opacity: at(v, [0.08, 0.16], [0, 1]),
      transform: [
        { rotate: `${at(v, [0, 0.6], [200, 180])}deg` },
        { scaleY: at(v, [0.1, 0.3, 0.7], [0.5, 1.4, 0.9]) + 0.12 * Math.sin(v * 70) },
      ],
    };
  });
  const posts = useAnimatedStyle(() => {
    const wobble = at(t.get(), [0.58, 0.64, 0.72, 0.8, 0.88], [0, 1, -0.6, 0.3, 0]);
    return { transform: [{ rotate: `${wobble * 5}deg` }, { scaleY: 1 + wobble * 0.07 }] };
  });

  return (
    <>
      <Impact t={t} start={0.58} x={150} y={92} />
      <Animated.View style={[{ position: 'absolute', left: 45, top: 60, transformOrigin: 'bottom' }, posts]}><Goalpost size={210} /></Animated.View>
      <Animated.View style={[styles.ball, ball]}>
        <Animated.View style={[styles.trailBelow, fire]}><Flame size={84} /></Animated.View>
        <Animated.View style={spin}><Football size={88} /></Animated.View>
      </Animated.View>
    </>
  );
}

function Impact({ t, start, x, y }: Clock & { start: number; x: number; y: number }) {
  const style = useAnimatedStyle(() => ({
    opacity: at(t.get(), [start, start + 0.02, start + 0.2, start + 0.3], [0, 1, 1, 0]),
    transform: [{ scale: at(t.get(), [start, start + 0.14, start + 0.3], [0.3, 1.15, 1.3]) }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: x - 130, top: y - 130 }, style]}><Burst size={260} /></Animated.View>;
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.primarySoft, borderRadius: radius.md },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: radius.md },
  layer: { ...StyleSheet.absoluteFill },
  ball: { position: 'absolute', left: 100, top: 100, width: 100, height: 100, alignItems: 'center', justifyContent: 'center' },
  trail: { position: 'absolute', left: -2, top: -62, transformOrigin: 'bottom' },
  trailBelow: { position: 'absolute', left: 8, top: -51, transformOrigin: 'bottom' },
});
