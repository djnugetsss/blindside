import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Basketball, Flame, Football } from '@/components/art';
import { Text, useScreenSize } from '@/components/ui';
import { SPORTS } from '@/game/config';
import { viewGame } from '@/game/engine';
import { gameResult } from '@/game/scoring';
import { streakOf, type History } from '@/game/streak';
import type { Game, Sport } from '@/game/types';
import { loadGame, loadHistory } from '@/lib/storage';
import { useToday } from '@/lib/use-today';
import { colors, radius, space, stroke } from '@/theme';

const SPORT_KEYS: Sport[] = ['nba', 'nfl'];

function status(game: Game | null | undefined): { detail: string; action: string } {
  if (!game) return { detail: '15 cards, $15, one try', action: 'Play' };
  const view = viewGame(game);
  if (view.isOver) return { detail: `You scored ${gameResult(game).percent}%. New cards tomorrow`, action: 'See lineup' };
  return { detail: `Card ${view.cardNumber} of ${game.cards.length}, $${view.budget} left`, action: 'Resume' };
}

function SportCard({ sport, game, streak, onOpen }: { sport: Sport; game: Game | null | undefined; streak: number; onOpen: () => void }) {
  const { detail, action } = status(game);
  const { label } = SPORTS[sport];
  const screen = useScreenSize();
  const compact = screen === 'compact';
  const band = { compact: 96, regular: 116, tall: 128 }[screen];
  return (
    <Pressable
      testID={`play-${sport}`}
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${detail}. ${streak > 0 ? `${streak} day streak. ` : ''}${action}`}
      onPress={onOpen}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.band, { height: band, backgroundColor: sport === 'nba' ? colors.primarySoft : colors.accentSoft }]}>
        {sport === 'nba' ? (
          <View style={[styles.art, { right: -band * 0.3, top: -band * 0.42 }]}><Basketball size={band * 2.3} /></View>
        ) : (
          <View style={[styles.art, { right: -band * 0.35, top: -band * 0.3, transform: [{ rotate: '-20deg' }] }]}><Football size={band * 2.6} /></View>
        )}
        {streak > 0 && (
          <View style={styles.streak}><Flame size={18} /><Text variant="label" style={styles.streakText}>{streak}</Text></View>
        )}
      </View>
      <View style={[styles.body, compact && styles.bodyCompact]}>
        <View style={styles.grow}>
          <Text variant="title">{label}</Text>
          <Text muted>{detail}</Text>
        </View>
        <View style={styles.pill}><Text variant="label">{action}</Text></View>
      </View>
    </Pressable>
  );
}

type Saved = { game: Game | null; history: History };

export default function Home() {
  const today = useToday();
  const [saved, setSaved] = useState<{ date: string } & Partial<Record<Sport, Saved>>>({ date: today });
  const opening = useRef(false);

  useFocusEffect(
    useCallback(() => {
      opening.current = false;
      let active = true;
      Promise.all(SPORT_KEYS.map(async (s) => ({ game: await loadGame(s, today), history: await loadHistory(s) }))).then(
        ([nba, nfl]) => active && setSaved({ date: today, nba, nfl }),
        // Storage trouble shows up on the play screen. Home still works.
        () => {},
      );
      return () => {
        active = false;
      };
    }, [today]),
  );

  // A double tap must not open the same game twice.
  const open = (sport: Sport) => {
    if (opening.current) return;
    opening.current = true;
    router.push({ pathname: '/play/[sport]', params: { sport } });
  };
  const [year, month, day] = today.split('-').map(Number);

  return (
    <SafeAreaView style={styles.screen}>
      <View>
        <Text variant="logo" accessibilityRole="header">blindside</Text>
        <Text muted>{new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })}</Text>
      </View>
      <View style={styles.cards}>
        {SPORT_KEYS.map((sport) => {
          // Yesterday's result must not flash up while the new day loads.
          const mine = saved.date === today ? saved[sport] : undefined;
          return (
            <SportCard key={sport} sport={sport} game={mine?.game} streak={mine ? streakOf(mine.history, today).current : 0} onOpen={() => open(sport)} />
          );
        })}
      </View>
      <View style={styles.footer}>
        <Pressable testID="credits" accessibilityRole="link" hitSlop={space.sm} onPress={() => router.push('/credits')}>
          <Text variant="caption" muted>Data credits</Text>
        </Pressable>
        <Pressable testID="privacy" accessibilityRole="link" hitSlop={space.sm} onPress={() => router.push('/privacy')}>
          <Text variant="caption" muted>Privacy</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.md, backgroundColor: colors.background },
  cards: { flex: 1, gap: space.lg, paddingTop: space.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: stroke.thin, borderColor: colors.border, overflow: 'hidden' },
  pressed: { opacity: 0.7 },
  band: { overflow: 'hidden' },
  streak: { position: 'absolute', left: space.md, top: space.md, flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: 12, paddingVertical: space.xs, borderRadius: radius.pill, backgroundColor: colors.mystery },
  streakText: { color: colors.onMystery },
  art: { position: 'absolute' },
  body: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  bodyCompact: { paddingVertical: space.md },
  grow: { flex: 1 },
  pill: { borderWidth: stroke.bold, borderColor: colors.text, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.sm },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: space.xl, paddingVertical: space.sm },
});
