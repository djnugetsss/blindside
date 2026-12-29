import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import type { Slot } from '@/game/engine';
import { colors, radius, size, space, stroke } from '@/theme';

import { Text } from './ui';

type Props = {
  budget: number;
  slots: Slot[];
  /** The slot the current card would fill. */
  target: number;
  reduceMotion: boolean;
  onLayout: (e: LayoutChangeEvent) => void;
  onSlotsLayout: (e: LayoutChangeEvent) => void;
};

/** Money left and the five slots. Always on screen while drafting. */
export function StatusRow({ budget, slots, target, reduceMotion, onLayout, onSlotsLayout }: Props) {
  return (
    <View style={styles.row} onLayout={onLayout}>
      <Budget value={budget} reduceMotion={reduceMotion} />
      <View style={styles.slots} onLayout={onSlotsLayout}>
        {slots.map((slot, i) => <SlotBox key={i} slot={slot} isTarget={i === target} reduceMotion={reduceMotion} />)}
      </View>
    </View>
  );
}

function Budget({ value, reduceMotion }: { value: number; reduceMotion: boolean }) {
  const [counted, setCounted] = useState(value);
  const scale = useSharedValue(1);
  const shown = reduceMotion ? value : counted;

  useEffect(() => {
    if (counted === value || reduceMotion) return;
    const timer = setTimeout(() => {
      setCounted((n) => n + Math.sign(value - n));
      scale.set(withSequence(withTiming(1.18, { duration: 40 }), withTiming(1, { duration: 60 })));
    }, 75);
    return () => clearTimeout(timer);
  }, [counted, reduceMotion, scale, value]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <View accessible accessibilityLabel={`$${value} left`} style={styles.budget}>
      <Animated.View style={[styles.money, style]}><Text variant="title" style={styles.moneyText}>${shown}</Text></Animated.View>
      <Text variant="caption" muted>left</Text>
    </View>
  );
}

function SlotBox({ slot, isTarget, reduceMotion }: { slot: Slot; isTarget: boolean; reduceMotion: boolean }) {
  const filled = !!slot.card;
  const wasFilled = useRef(filled);
  const squash = useSharedValue(0);

  useEffect(() => {
    if (filled && !wasFilled.current && !reduceMotion) {
      // Hit from below: flatten, then bounce back past full size.
      squash.set(withSequence(withTiming(1, { duration: 60 }), withSpring(0, { duration: 420, dampingRatio: 0.32 })));
    }
    wasFilled.current = filled;
  }, [filled, reduceMotion, squash]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 + squash.get() * 0.28 }, { scaleY: 1 - squash.get() * 0.3 }],
  }));

  return (
    <Animated.View
      accessible
      accessibilityLabel={slot.card ? `${slot.pos} filled for $${slot.card.price}` : `${slot.pos} open`}
      style={[styles.slot, isTarget && styles.target, filled && styles.filled, style]}>
      <Text variant="label" muted={!filled && !isTarget}>{slot.pos}</Text>
      {slot.card && <Text variant="caption">${slot.card.price}</Text>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  budget: { width: size.budget },
  money: { transformOrigin: 'left' },
  moneyText: { fontSize: 32, lineHeight: 38 },
  slots: { flex: 1, flexDirection: 'row', gap: 6 },
  slot: { flex: 1, height: size.slot, borderRadius: radius.sm, backgroundColor: colors.track, borderWidth: stroke.bold, borderColor: colors.track, alignItems: 'center', justifyContent: 'center' },
  target: { backgroundColor: colors.surface, borderColor: colors.primary },
  filled: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
});
