import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Draft } from '@/components/draft';
import { Results } from '@/components/results';
import { Text, TopBar } from '@/components/ui';
import { viewGame } from '@/game/engine';
import { gameResult } from '@/game/scoring';
import { streakOf, type History } from '@/game/streak';
import type { Game, Sport } from '@/game/types';
import { loadHistory, openGame, saveGame } from '@/lib/storage';
import { useToday } from '@/lib/use-today';
import { colors, space } from '@/theme';

export default function Play() {
  const { sport: param } = useLocalSearchParams<{ sport: string }>();
  const sport: Sport = param === 'nfl' ? 'nfl' : 'nba';
  const [game, setGame] = useState<Game | null>(null);
  const [history, setHistory] = useState<History>({});
  const [failed, setFailed] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [playedNow, setPlayedNow] = useState(false);
  // At midnight a game in play can be finished, and still counts for its own day.
  const today = useToday(drafting || playedNow);

  useEffect(() => {
    let active = true;
    Promise.all([openGame(sport, today), loadHistory(sport)]).then(
      ([opened, past]) => {
        if (!active) return;
        setGame(opened);
        setHistory(past);
        setPlayedNow(false);
        setDrafting(!viewGame(opened).isOver);
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [sport, today]);

  const onDecide = (next: Game) => {
    setGame(next);
    if (viewGame(next).isOver) setHistory({ ...history, [next.date]: gameResult(next).percent });
    saveGame(next).catch(() => setFailed(true));
  };
  // Every session that starts with drafting ends with the reveal; opening a finished game skips it.
  const onFinished = useCallback(() => {
    setPlayedNow(true);
    setDrafting(false);
  }, []);

  return (
    <SafeAreaView style={styles.screen}>
      {failed && (
        <View style={styles.pad}>
          {!game && <TopBar title="" />}
          <Text variant="label">Your game could not be saved on this phone.</Text>
        </View>
      )}
      {game && (drafting
        ? <Draft key={`${sport} ${game.date}`} game={game} onDecide={onDecide} onFinished={onFinished} />
        : <Results key={`${sport} ${game.date}`} game={game} reveal={playedNow} streak={streakOf(history, game.date)} />)}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  pad: { paddingHorizontal: space.lg },
});
