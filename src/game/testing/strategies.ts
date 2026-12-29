import { decide, draftBlock, newGame, viewGame } from '../engine';
import { gameResult } from '../scoring';
import type { Card, Game, Position, Sport } from '../types';

/** Only what is on screen for a card. Bots never receive names, tiers, or later cards. */
type Seen = Pick<Card, 'pos' | 'stats' | 'price'>;
type Turn = { card: Seen; seen: Seen[]; cardsLeft: number; openSlots: number; maxSpend: number };
export type Strategy = (turn: Turn) => boolean;

/** The published scoring rule applied to the visible stat line. */
export function visibleScore({ stats: s }: Seen): number {
  if ('pts' in s) return s.pts + 1.2 * s.reb + 1.5 * s.ast + 3 * s.stl + 3 * s.blk;
  return s.passYds / 25 + 4 * s.passTd - 2 * s.int + (s.rushYds + s.recYds) / 10 + 6 * (s.rushTd + s.recTd) + s.rec;
}

/** A "decent" season per position, in round numbers a fan would know. */
export const DECENT: Record<Position, number> = {
  PG: 30, SG: 27, SF: 26, PF: 30, C: 30, QB: 230, RB: 190, WR: 190, TE: 130,
};

/** Drafts every card the rules allow. */
export const takeEverything: Strategy = () => true;

/** Wants a decent player at a fair price, and gets less picky as cards run out. */
export const valueShopper: Strategy = ({ card, cardsLeft }) => {
  const quality = visibleScore(card) / DECENT[card.pos];
  if (cardsLeft < 4) return true;
  return quality >= (cardsLeft >= 8 ? 1 : 0.8) && quality / card.price >= 0.22;
};

/** No outside knowledge at all: compares a card with the ones seen so far today. */
export const compareOnly: Strategy = ({ card, seen, cardsLeft }) => {
  const same = seen.filter((c) => c.pos === card.pos);
  if (cardsLeft < 4) return true;
  const rest = same.length ? same : seen;
  if (!rest.length) return false;
  return visibleScore(card) > Math.max(...rest.map(visibleScore));
};

export function playOut(sport: Sport, cards: Card[], strategy: Strategy): Game {
  let game = newGame(sport, '', cards);
  for (let v = viewGame(game); !v.isOver; v = viewGame(game)) {
    const i = game.decisions.length;
    const draft = !draftBlock(v) && strategy({
      card: cards[i], seen: cards.slice(0, i), cardsLeft: cards.length - i,
      openSlots: v.openSlots, maxSpend: v.maxSpend,
    });
    game = decide(game, draft ? 'draft' : 'pass');
  }
  return game;
}

export function averagePercent(sport: Sport, days: Card[][], strategy: Strategy): number {
  const total = days.reduce((sum, cards) => {
    const r = gameResult(playOut(sport, cards, strategy));
    return sum + (100 * r.score) / r.best.score;
  }, 0);
  return total / days.length;
}
