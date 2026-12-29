import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutRectangle } from 'react-native';

import { SPORTS } from '@/game/config';
import { decide, draftBlock, viewGame } from '@/game/engine';
import type { Decision, Game } from '@/game/types';
import { haptics } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { colors, size, space } from '@/theme';

import { PlayerCard } from './player-card';
import { Scene } from './scene';
import { StatusRow } from './status-row';
import { SwipeCard, type Exit } from './swipe-card';
import { Button, Text, TopBar, useScreenSize } from './ui';

/** Drafting a card at this price or more plays the dunk or field goal. */
const SCENE_PRICE = 4;

type Props = {
  game: Game;
  /** Called the moment a decision is made, before any animation, so it can be saved. */
  onDecide: (next: Game) => void;
  /** Called once the last animation ends. */
  onFinished: () => void;
};

export function Draft({ game, onDecide, onFinished }: Props) {
  // What the player sees. It trails the saved game by one card's exit animation.
  const [shown, setShown] = useState(game);
  const [leaving, setLeaving] = useState<{ exit: Exit; next: Game } | null>(null);
  const [scene, setScene] = useState(false);
  const locked = useRef(false);
  const layout = useRef<Partial<Record<'status' | 'slots' | 'card', LayoutRectangle>>>({});
  const [cardSize, setCardSize] = useState({ width: 0, height: 0 });
  const reduceMotion = useReduceMotion();
  const compact = useScreenSize() === 'compact';

  const view = viewGame(shown);
  const card = view.current;
  const block = draftBlock(view);
  const target = card ? view.slots.findIndex((s) => !s.card && s.pos === card.pos) : -1;
  const finished = view.isOver && !scene;

  // The next card is ready once the last one has landed and any scene has ended.
  useEffect(() => {
    if (!leaving && !scene) locked.current = false;
  }, [leaving, scene, shown]);

  useEffect(() => {
    if (finished) onFinished();
  }, [finished, onFinished]);

  const choose = (decision: Decision) => {
    if (locked.current || !card || (decision === 'draft' && block)) return;
    locked.current = true;
    const next = decide(shown, decision);
    onDecide(next);

    const big = decision === 'draft' && card.price >= SCENE_PRICE;
    if (decision === 'pass') haptics.pass();
    else haptics.draft();
    if (reduceMotion) {
      setShown(next);
      return;
    }
    const { status, slots, card: area } = layout.current;
    let [dx, dy] = [0, -300];
    if (status && slots && area) {
      dx = status.x + slots.x + ((target + 0.5) * slots.width) / view.slots.length - (area.x + area.width / 2);
      dy = status.y + status.height / 2 - (area.y + area.height / 2);
    }
    setLeaving({ exit: { decision, dx, dy }, next });
    setScene(big);
  };

  const landed = useCallback(() => {
    if (!leaving) return;
    setShown(leaving.next);
    setLeaving(null);
  }, [leaving]);
  const endScene = useCallback(() => setScene(false), []);

  let hint = 'Swipe right to draft, left to pass';
  if (block === 'slot') hint = card?.pos === 'WR' ? 'Both WR slots are filled' : `Your ${card?.pos} slot is filled`;
  if (block === 'budget') hint = `Too pricey. You can spend up to $${view.maxSpend} now`;

  // While a scene outlasts the landing, the next card waits behind it.
  const showCard = card && (leaving || !scene);

  return (
    <View style={[styles.screen, compact && styles.screenCompact]}>
      <TopBar title={SPORTS[game.sport].label} right={`Card ${view.cardNumber} of ${game.cards.length}`} />
      <StatusRow
        budget={view.budget}
        slots={view.slots}
        target={target}
        reduceMotion={reduceMotion}
        onLayout={(e) => { layout.current.status = e.nativeEvent.layout; }}
        onSlotsLayout={(e) => { layout.current.slots = e.nativeEvent.layout; }}
      />
      <View
        style={styles.stage}
        onLayout={(e) => {
          layout.current.card = e.nativeEvent.layout;
          setCardSize(e.nativeEvent.layout);
        }}>
        {scene && <Scene sport={game.sport} {...cardSize} onDone={endScene} />}
        {showCard && (
          <SwipeCard
            key={shown.decisions.length}
            canDraft={!block}
            exit={leaving?.exit ?? null}
            reduceMotion={reduceMotion}
            onSwipe={choose}
            onExited={landed}>
            <PlayerCard card={card} sport={game.sport} />
          </SwipeCard>
        )}
      </View>
      <View style={styles.hint}>
        <Text variant="caption" muted={!block} numberOfLines={1} adjustsFontSizeToFit style={styles.center}>{showCard ? hint : ''}</Text>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}><Button testID="pass" outline onPress={() => choose('pass')}>PASS</Button></View>
        <View style={styles.action}><Button testID="draft" disabled={!!block && !scene} onPress={() => choose('draft')}>DRAFT</Button></View>
      </View>
      {scene && <Pressable testID="skip" accessibilityRole="button" accessibilityLabel="Skip animation" onPress={endScene} style={styles.skip} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space.lg, paddingBottom: space.sm, gap: space.md, backgroundColor: colors.background },
  screenCompact: { gap: space.sm, paddingBottom: space.md },
  stage: { flex: 1 },
  hint: { height: size.hint, justifyContent: 'center' },
  center: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: space.md },
  action: { flex: 1 },
  skip: { ...StyleSheet.absoluteFill },
});
