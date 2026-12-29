import { useEffect, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Decision } from '@/game/types';
import { colors, motion, radius, space, stroke } from '@/theme';

import { MysteryBar, Text } from './ui';

export type Exit = { decision: Decision; dx: number; dy: number };

type Props = {
  children: ReactNode;
  canDraft: boolean;
  /** Set once a decision is made: the card flies by (dx, dy) into its slot, or off to the left. */
  exit: Exit | null;
  reduceMotion: boolean;
  onSwipe: (decision: Decision) => void;
  onExited: () => void;
};

/** Flips in, tilts and follows the finger, then leaves. Mounted fresh for each card. */
export function SwipeCard({ children, canDraft, exit, reduceMotion, onSwipe, onExited }: Props) {
  const { width } = useWindowDimensions();
  const limit = width / 3;
  const enter = useSharedValue(reduceMotion ? 1 : 0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const leave = useSharedValue(0);
  const stamp = useSharedValue(0);

  useEffect(() => {
    if (!reduceMotion) enter.set(withSpring(1, { duration: motion.enter, dampingRatio: 0.55 }));
  }, [enter, reduceMotion]);

  useEffect(() => {
    if (!exit) return;
    const finish = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(onExited);
    };
    if (exit.decision === 'draft') {
      stamp.set(withTiming(1, { duration: 80 }));
      const ease = Easing.inOut(Easing.cubic);
      x.set(withDelay(60, withTiming(exit.dx, { duration: motion.fly - 60, easing: ease })));
      // Dips first, like a jump, then shoots up.
      y.set(withTiming(exit.dy, { duration: motion.fly, easing: Easing.bezier(0.5, -0.35, 0.6, 1) }));
      leave.set(withTiming(1, { duration: motion.fly, easing: Easing.in(Easing.quad) }, finish));
    } else {
      stamp.set(withTiming(-1, { duration: 80 }));
      x.set(withTiming(-width * 1.3, { duration: motion.pass, easing: Easing.in(Easing.quad) }, finish));
    }
  }, [exit, leave, onExited, stamp, width, x, y]);

  const pan = usePanGesture({
    testID: 'swipe-card',
    enabled: !exit,
    activeOffsetX: [-12, 12],
    failOffsetY: [-16, 16],
    onUpdate: (e) => {
      'worklet';
      x.set(e.translationX > 0 && !canDraft ? e.translationX / 6 : e.translationX);
      y.set(e.translationY / 5);
    },
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled && e.translationX > limit && canDraft) scheduleOnRN(onSwipe, 'draft');
      else if (!e.canceled && e.translationX < -limit) scheduleOnRN(onSwipe, 'pass');
      else {
        x.set(withSpring(0, { duration: 350, dampingRatio: 0.5 }));
        y.set(withSpring(0, { duration: 350, dampingRatio: 0.5 }));
      }
    },
  });

  const move = useAnimatedStyle(() => {
    const e = enter.get();
    const shrink = 1 - leave.get() * 0.86;
    const tilt = reduceMotion ? 0 : interpolate(x.get(), [-width, width], [-22, 22], Extrapolation.CLAMP);
    return {
      opacity: interpolate(leave.get(), [0.85, 1], [1, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: x.get() },
        { translateY: y.get() + (1 - e) * 90 },
        { rotate: `${tilt * (1 - leave.get())}deg` },
        { scale: (0.7 + 0.3 * e) * shrink },
      ],
    };
  });
  // The front and back swap at the halfway point, when the card is edge-on.
  const front = useAnimatedStyle(() => ({
    opacity: enter.get() > 0.5 ? 1 : 0,
    transform: [{ perspective: 900 }, { rotateY: `${(1 - enter.get()) * 180}deg` }],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: enter.get() > 0.5 ? 0 : 1,
    transform: [{ perspective: 900 }, { rotateY: `${-enter.get() * 180}deg` }],
  }));
  const draftStamp = useAnimatedStyle(() => {
    const p = canDraft ? Math.max(stamp.get(), interpolate(x.get(), [limit * 0.25, limit], [0, 1], Extrapolation.CLAMP)) : 0;
    return { opacity: p, transform: [{ rotate: '-14deg' }, { scale: 1.5 - 0.5 * p }] };
  });
  const passStamp = useAnimatedStyle(() => {
    // A drafted card can fly left to its slot, which must not look like a pass.
    const p = stamp.get() > 0 ? 0 : Math.max(-stamp.get(), interpolate(x.get(), [-limit, -limit * 0.25], [1, 0], Extrapolation.CLAMP));
    return { opacity: p, transform: [{ rotate: '14deg' }, { scale: 1.5 - 0.5 * p }] };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.fill, move]}>
        <Animated.View style={[styles.fill, front]}>
          {children}
          <Animated.View pointerEvents="none" style={[styles.stamp, styles.draft, draftStamp]}>
            <Text variant="title" accessible={false}>DRAFT</Text>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.stamp, styles.pass, passStamp]}>
            <Text variant="title" accessible={false}>PASS</Text>
          </Animated.View>
        </Animated.View>
        <Animated.View pointerEvents="none" accessibilityElementsHidden style={[styles.back, back]}>
          <View style={styles.backInner}><MysteryBar fill /></View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  back: { ...StyleSheet.absoluteFill, backgroundColor: colors.primary, borderRadius: radius.md, padding: space.md },
  backInner: { flex: 1, borderRadius: radius.sm, borderWidth: stroke.bold, borderColor: colors.onColor, padding: space.lg, justifyContent: 'center' },
  // Low on the card, so it never covers points or yards.
  stamp: { position: 'absolute', bottom: '18%', paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.sm, borderWidth: 4, borderColor: colors.onColor },
  draft: { left: space.lg, backgroundColor: colors.primary },
  pass: { right: space.lg, backgroundColor: colors.accentSoft },
});
