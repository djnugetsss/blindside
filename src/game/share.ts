import { SPORTS } from './config';
import { gameResult } from './scoring';
import type { Game } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Spoiler-free: a square per slot, and never a player's name or stats. */
export function shareText(game: Game, streak: number): string {
  const { slots, best, percent } = gameResult(game);
  const ideal = new Set(best.slots.map((s) => s.card?.id));
  const squares = slots.map((s) => (!s.card ? '⬛' : ideal.has(s.card.id) ? '🟧' : '⬜')).join('');
  const [, month, day] = game.date.split('-').map(Number);
  return [
    `blindside ${game.sport === 'nba' ? '🏀' : '🏈'} ${SPORTS[game.sport].label}, ${MONTHS[month - 1]} ${day}`,
    `${squares} ${percent}%`,
    ...(streak > 1 ? [`🔥 ${streak} day streak`] : []),
  ].join('\n');
}
