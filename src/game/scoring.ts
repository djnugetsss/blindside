import { BUDGET, SPORTS } from './config';
import { viewGame, type Slot } from './engine';
import type { Card, Game, Sport } from './types';

/** Scores have one decimal; rounding removes floating point dust so equal lineups compare equal. */
const round1 = (n: number) => Math.round(n * 10) / 10;

export function lineupScore(sport: Sport, slots: readonly Slot[]): number {
  const { benchwarmer } = SPORTS[sport];
  return round1(slots.reduce((sum, s) => sum + (s.card?.score ?? benchwarmer), 0));
}

/**
 * Tries every legal lineup. An empty slot costs $1, because $1 is always held
 * back for it, so this matches exactly what a player could draft.
 */
export function bestLineup(sport: Sport, cards: readonly Card[]): { slots: Slot[]; score: number } {
  const { slots: positions, benchwarmer } = SPORTS[sport];
  let best: (Card | null)[] = [];
  let bestScore = -Infinity;
  const chosen: (Card | null)[] = [];

  const search = (slot: number, money: number, score: number) => {
    const left = positions.length - slot;
    if (money < left) return;
    if (left === 0) {
      if (round1(score) > bestScore) {
        bestScore = round1(score);
        best = [...chosen];
      }
      return;
    }
    for (const card of [...cards.filter((c) => c.pos === positions[slot]), null]) {
      if (card && chosen.includes(card)) continue;
      chosen.push(card);
      search(slot + 1, money - (card?.price ?? 1), score + (card?.score ?? benchwarmer));
      chosen.pop();
    }
  };
  search(0, BUDGET, 0);
  return { slots: positions.map((pos, i) => ({ pos, card: best[i] })), score: bestScore };
}

export type Result = {
  slots: Slot[];
  score: number;
  best: { slots: Slot[]; score: number };
  /** Whole percent of the best score. Only a perfect lineup shows 100. */
  percent: number;
};

export function gameResult(game: Game): Result {
  const { slots } = viewGame(game);
  const score = lineupScore(game.sport, slots);
  const best = bestLineup(game.sport, game.cards);
  return { slots, score, best, percent: Math.floor((score / best.score) * 100) };
}
