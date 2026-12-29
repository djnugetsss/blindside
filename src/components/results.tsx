import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, ScrollView, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { SPORTS } from '@/game/config';
import type { Slot } from '@/game/engine';
import { gameResult } from '@/game/scoring';
import { shareText } from '@/game/share';
import { scoringRule } from '@/game/stats';
import type { Streak } from '@/game/streak';
import type { Game, Sport } from '@/game/types';
import { haptics } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { colors, fonts, motion, radius, size, space, stroke } from '@/theme';

import { Flame } from './art';
import { FireCelebration } from './fire';
import { Button, MysteryBar, Text, TopBar, useScreenSize } from './ui';

const FIRE_PERCENT = 95;

/** With `reveal`, names appear one by one and the percentage counts up. Any touch skips to the end. */
export function Results({ game, reveal, streak }: { game: Game; reveal: boolean; streak: Streak }) {
  const [result] = useState(() => gameResult(game));
  const { slots, best, percent, score } = result;
  const reduceMotion = useReduceMotion();
  const compact = useScreenSize() === 'compact';
  const animate = reveal && !reduceMotion;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  // 0 to 5: names shown. One past that: counting. Two past: done.
  const counting = slots.length + 1;
  const done = slots.length + 2;
  const [step, setStep] = useState(animate ? 0 : done);
  const [count, setCount] = useState(0);
  const isDone = step >= done;
  const onFire = percent >= FIRE_PERCENT;

  useEffect(() => {
    if (step >= counting) return;
    const timer = setTimeout(() => {
      const next = step + 1;
      if (next <= slots.length) haptics.reveal();
      // On a short phone the last names sit under the button, so bring them into view and come back.
      if (compact && next === slots.length - 1) scroll.current?.scrollToEnd({ animated: true });
      if (compact && next === counting) scroll.current?.scrollTo({ y: 0, animated: true });
      setStep(next);
    }, step === 0 ? motion.reveal * 1.4 : motion.reveal);
    return () => clearTimeout(timer);
  }, [compact, counting, slots.length, step]);

  useEffect(() => {
    if (step !== counting) return;
    const start = Date.now();
    let frame = requestAnimationFrame(function tick() {
      const p = Math.min(1, (Date.now() - start) / motion.count);
      setCount(Math.round(percent * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
      else setStep(done);
    });
    return () => cancelAnimationFrame(frame);
  }, [counting, done, percent, step]);

  // Haptics play for the first showing only, not when looking back at an old result.
  useEffect(() => {
    if (!isDone || !reveal) return;
    haptics.done();
    AccessibilityInfo.announceForAccessibility(`${percent} percent of the best possible lineup`);
    if (!onFire) return;
    const timers = [250, 420, 590, 760].map((ms) => setTimeout(haptics.slam, ms));
    return () => timers.forEach(clearTimeout);
  }, [isDone, onFire, percent, reveal]);

  const skip = () => {
    if (isDone) return;
    scroll.current?.scrollTo({ y: 0, animated: true });
    setStep(done);
  };
  const share = () => {
    Share.share({ message: shareText(game, streak.current) }).catch(() => {});
  };
  const mine = new Set(slots.flatMap((s) => (s.card ? [s.card.id] : [])));

  return (
    <View style={styles.screen}>
      <View style={styles.pad}><TopBar title={SPORTS[game.sport].label} right={isDone && streak.current > 1 ? `${streak.current} day streak` : undefined} /></View>
      <View style={styles.main}>
      <ScrollView ref={scroll} onTouchStart={skip} contentContainerStyle={styles.content}>
        <View>
          <Percent value={isDone ? percent : step === counting ? count : null} pop={isDone && animate} onFire={isDone && onFire} />
          <Text variant="heading">of the best possible lineup</Text>
          <Text muted style={styles.sub}>
            {isDone ? `You scored ${score.toFixed(1)}. The best was ${best.score.toFixed(1)}.` : 'Here is who you drafted'}
          </Text>
        </View>
        <Lineup title="Your lineup" slots={slots} sport={game.sport} revealed={step} animate={animate} />
        {isDone && (
          <Animated.View entering={animate ? FadeIn.duration(300) : undefined} style={styles.after}>
            <Streaks {...streak} />
            <Lineup title="Best lineup" slots={best.slots} sport={game.sport} mine={mine} />
            <Text variant="caption" muted>
              {game.sport === 'nba'
                ? `Score = ${scoringRule('PG')}, per game.`
                : 'Scores are full-season PPR fantasy points. They include lost fumbles, two-point conversions and any stats a card did not show.'}
            </Text>
          </Animated.View>
        )}
      </ScrollView>
      {isDone && animate && onFire && <FireCelebration />}
      </View>
      <View style={styles.footer}>
        <View style={styles.main}><Button testID="share" outline disabled={!isDone} onPress={share}>Share</Button></View>
        <View style={styles.main}><Button testID="done" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>Done</Button></View>
      </View>
    </View>
  );
}

function Streaks({ current, best, played }: Streak) {
  const cells = [['Day streak', current], ['Best streak', best], ['Played', played]] as const;
  return (
    <View style={styles.streaks}>
      {cells.map(([label, value]) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.main}>
          <Text variant="title">{value}</Text>
          <Text variant="caption" muted>{label}</Text>
        </View>
      ))}
    </View>
  );
}

function Percent({ value, pop, onFire }: { value: number | null; pop: boolean; onFire: boolean }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (pop) scale.set(withSequence(withTiming(0.86, { duration: 70 }), withSpring(1, { duration: 500, dampingRatio: 0.3 })));
  }, [pop, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: 2 - scale.get() }, { scaleY: scale.get() }] }));

  return (
    <Animated.View accessible accessibilityLabel={value === null ? 'Score hidden' : `${value} percent`} style={[styles.percent, style]}>
      <Text variant="score" numberOfLines={1}>{value ?? '??'}</Text>
      <Text variant="hero" style={styles.sign}>%</Text>
      {onFire && <View style={styles.badge}><Flame size={size.touch} /></View>}
    </Animated.View>
  );
}

function Lineup({ title, slots, sport, mine, revealed = Infinity, animate = false }: {
  title: string;
  slots: Slot[];
  sport: Sport;
  mine?: Set<string>;
  revealed?: number;
  animate?: boolean;
}) {
  return (
    <View>
      <Text variant="heading" accessibilityRole="header" style={styles.title}>{title}</Text>
      {slots.map((slot, i) => (
        <View key={i} style={[styles.row, i > 0 && styles.divider]}>
          <View style={[styles.pos, mine ? styles.posBest : styles.posMine, !slot.card && styles.posEmpty]}>
            <Text variant="label">{slot.pos}</Text>
          </View>
          {i < revealed
            ? <Player slot={slot} sport={sport} picked={!!slot.card && !!mine?.has(slot.card.id)} animate={animate} />
            : <View style={styles.name}><MysteryBar /></View>}
        </View>
      ))}
    </View>
  );
}

function Player({ slot: { card }, sport, picked, animate }: { slot: Slot; sport: Sport; picked: boolean; animate: boolean }) {
  const show = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate) show.set(withSpring(1, { duration: 380, dampingRatio: 0.45 }));
  }, [animate, show]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: show.get() }, { scaleX: 1.12 - show.get() * 0.12 }] }));

  return (
    <Animated.View accessible style={[styles.player, style]}>
      <View style={styles.name}>
        <Text variant="label">{card ? card.name : 'Benchwarmer'}</Text>
        <Text variant="caption" muted>
          {card ? `${card.team}, ${card.season}, $${card.price}` : 'Slot left empty'}
          {picked && <Text variant="caption" style={styles.picked}>  You had this one</Text>}
        </Text>
      </View>
      <Text variant="heading">{(card?.score ?? SPORTS[sport].benchwarmer).toFixed(1)}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { flex: 1 },
  streaks: { flexDirection: 'row', gap: space.md, paddingVertical: space.md, borderTopWidth: stroke.thin, borderBottomWidth: stroke.thin, borderColor: colors.border },
  pad: { paddingHorizontal: space.lg },
  content: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xl, gap: space.xl },
  after: { gap: space.xl },
  percent: { flexDirection: 'row', alignItems: 'baseline', alignSelf: 'flex-start', transformOrigin: 'bottom' },
  sign: { color: colors.accent },
  badge: { alignSelf: 'center', marginLeft: space.sm },
  sub: { marginTop: space.xs },
  title: { marginBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 68 },
  divider: { borderTopWidth: stroke.thin, borderColor: colors.border },
  pos: { width: size.touch, height: size.touch, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  posMine: { backgroundColor: colors.primary },
  posBest: { backgroundColor: colors.primarySoft },
  posEmpty: { backgroundColor: colors.track },
  player: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 },
  name: { flex: 1 },
  picked: { fontFamily: fonts.bold, color: colors.text },
  footer: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: stroke.thin, borderColor: colors.border, backgroundColor: colors.background },
});
