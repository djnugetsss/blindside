import { BUDGET, SPORTS } from './config';
import type { Card, Decision, Game, Position, Sport } from './types';

export type Slot = { pos: Position; card: Card | null };

export type GameView = {
  slots: Slot[];
  budget: number;
  openSlots: number;
  /** Most that can be spent now while keeping $1 for every other open slot. */
  maxSpend: number;
  /** The card on offer, or null once the game is over. */
  current: Card | null;
  cardNumber: number;
  isOver: boolean;
};

export type DraftBlock = 'over' | 'slot' | 'budget';

export function newGame(sport: Sport, date: string, cards: Card[]): Game {
  return { sport, date, cards, decisions: [] };
}

export function viewGame(game: Game): GameView {
  const slots: Slot[] = SPORTS[game.sport].slots.map((pos) => ({ pos, card: null }));
  let budget = BUDGET;
  game.decisions.forEach((decision, i) => {
    if (decision !== 'draft') return;
    const card = game.cards[i];
    const slot = slots.find((s) => s.pos === card.pos && !s.card);
    if (!slot) throw new Error(`No open ${card.pos} slot`);
    slot.card = card;
    budget -= card.price;
  });
  const openSlots = slots.filter((s) => !s.card).length;
  const index = game.decisions.length;
  const isOver = openSlots === 0 || index >= game.cards.length;
  return {
    slots,
    budget,
    openSlots,
    maxSpend: openSlots === 0 ? 0 : budget - (openSlots - 1),
    current: isOver ? null : game.cards[index],
    cardNumber: Math.min(index + 1, game.cards.length),
    isOver,
  };
}

/** Why the current card can't be drafted, or null if it can. */
export function draftBlock(view: GameView): DraftBlock | null {
  const card = view.current;
  if (!card) return 'over';
  if (!view.slots.some((s) => s.pos === card.pos && !s.card)) return 'slot';
  if (card.price > view.maxSpend) return 'budget';
  return null;
}

export function decide(game: Game, decision: Decision): Game {
  const view = viewGame(game);
  if (view.isOver) throw new Error('The game is over');
  const block = decision === 'draft' ? draftBlock(view) : null;
  if (block) throw new Error(`Cannot draft: ${block}`);
  return { ...game, decisions: [...game.decisions, decision] };
}
