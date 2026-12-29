import { MAX_PRICE, MIN_PRICE, SPORTS } from './config';
import { dayNumber } from './date';
import { createRng, shuffle, type Rng } from './random';
import { bestLineup } from './scoring';
import type { Card, PlayerSeason, Position, Sport } from './types';

const TIERS = [1, 2, 3, 4, 5];

/** Splits one position's players into five equal quality tiers, 1 (worst) to 5 (best). */
export function tiersFor(pool: readonly PlayerSeason[], pos: Position): PlayerSeason[][] {
  const ranked = pool
    .filter((p) => p.pos === pos)
    .sort((a, b) => a.score - b.score || (a.id < b.id ? -1 : 1));
  return TIERS.map((_, i) =>
    ranked.slice(
      Math.floor((i * ranked.length) / TIERS.length),
      Math.floor(((i + 1) * ranked.length) / TIERS.length),
    ),
  );
}

const clampPrice = (n: number) => Math.min(MAX_PRICE, Math.max(MIN_PRICE, n));

/**
 * Difficulty settings, tuned together with the benchwarmer scores and checked by
 * difficulty.test.ts. Tiers run from 1 (worst fifth of the pool) to 5 (best).
 */
const STAR_TIER = 5;
const DUD_TIER = 1;
const MIDDLING_TIERS = [1, 1, 2];
const TIER_PRICE = [2, 2, 3, 4, 4];
const MISPRICED = 0.4;
const MISPRICED_BY_TWO = 0.35;
/** Fairly priced cards sometimes go one step further out: a $5 star or a $1 dud. */
const EXTREME = 0.2;
/** A rare trap costs $5, so the top price is never a sure thing. */
const BIG_TRAP = 0.2;

/** A player can only appear every fifth day. */
export const ROTATION_DAYS = 5;

/** Every day has some expensive and some cheap cards. */
const PRICEY = { price: 4, min: 3, max: 6 };
const CHEAP = { price: 2, min: 5, max: 9 };

/**
 * Splits all players into five groups of equal strength, one per day in rotation, so
 * nobody can appear two days running. All of a player's seasons share a group.
 */
export function rotationGroups(pool: readonly PlayerSeason[]): Map<string, number> {
  const best = new Map<string, PlayerSeason>();
  for (const p of pool) {
    const current = best.get(p.playerId);
    if (!current || p.score > current.score || (p.score === current.score && p.id < current.id)) best.set(p.playerId, p);
  }
  const ranked = [...best.values()].sort((a, b) =>
    a.pos !== b.pos ? (a.pos < b.pos ? -1 : 1) : b.score - a.score || (a.id < b.id ? -1 : 1),
  );
  return new Map(ranked.map((p, i) => [p.playerId, i % ROTATION_DAYS]));
}

function priceFor(tier: number, isStar: boolean, rng: Rng): number {
  const base = TIER_PRICE[tier - 1];
  const wrong = isStar ? -1 : 1;
  if (rng() < MISPRICED) {
    if (!isStar && rng() < BIG_TRAP) return MAX_PRICE;
    return clampPrice(base + wrong * (rng() < MISPRICED_BY_TWO ? 2 : 1));
  }
  return clampPrice(base - (rng() < EXTREME ? wrong : 0));
}

type Tiers = Map<Position, PlayerSeason[][]>;

/**
 * Deals 15 cards. There is one star per slot somewhere in the day and the rest are
 * weak, so waiting pays. Some stars are bargains and some weak cards are traps.
 */
function dealCards(sport: Sport, seed: string, tiers: Tiers): Card[] {
  const rng = createRng(seed);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(rng() * items.length)];
  const usedPlayers = new Set<string>();
  const cards: Card[] = [];
  const { slots, cardMix } = SPORTS[sport];

  for (const [pos, count] of Object.entries(cardMix) as [Position, number][]) {
    const stars = slots.filter((s) => s === pos).length;
    for (let i = 0; i < count; i++) {
      const isStar = i < stars;
      const tier = isStar ? STAR_TIER : i === stars ? pick(MIDDLING_TIERS) : DUD_TIER;
      const seasons = tiers.get(pos)![tier - 1].filter((p) => !usedPlayers.has(p.playerId));
      // Player first, then season, so a long career doesn't mean showing up more often.
      const playerId = pick([...new Set(seasons.map((p) => p.playerId))]);
      const player = pick(seasons.filter((p) => p.playerId === playerId));
      usedPlayers.add(playerId);
      cards.push({ ...player, price: priceFor(tier, isStar, rng) });
    }
  }
  return shuffle(cards, rng);
}

export function hasFairPrices(cards: readonly Card[]): boolean {
  const pricey = cards.filter((c) => c.price >= PRICEY.price).length;
  const cheap = cards.filter((c) => c.price <= CHEAP.price).length;
  return pricey >= PRICEY.min && pricey <= PRICEY.max && cheap >= CHEAP.min && cheap <= CHEAP.max;
}

/**
 * The day's cards, decided only by sport and date. Redeals (the same way for everyone) if
 * the price mix is lopsided or the best lineup would need a benchwarmer.
 */
export function buildPuzzle(sport: Sport, date: string, pool: readonly PlayerSeason[]): Card[] {
  const groups = rotationGroups(pool);
  const today = dayNumber(date) % ROTATION_DAYS;
  const tiers: Tiers = new Map(
    (Object.keys(SPORTS[sport].cardMix) as Position[]).map((pos) => [
      pos,
      tiersFor(pool, pos).map((tier) => tier.filter((p) => groups.get(p.playerId) === today)),
    ]),
  );
  for (let attempt = 0; ; attempt++) {
    const cards = dealCards(sport, `blindside:${sport}:${date}:${attempt}`, tiers);
    if (attempt >= 100 || (hasFairPrices(cards) && bestLineup(sport, cards).slots.every((s) => s.card))) return cards;
  }
}
