import { POOLS } from '@/data';

import { BUDGET, CARDS_PER_DAY, SPORTS } from '../config';
import { localDateKey } from '../date';
import { decide, draftBlock, newGame, viewGame } from '../engine';
import { buildPuzzle, hasFairPrices, ROTATION_DAYS, tiersFor } from '../puzzle';
import { createRng } from '../random';
import { bestLineup, gameResult } from '../scoring';
import { shareText } from '../share';
import { statLine } from '../stats';
import { streakOf } from '../streak';
import type { Card, Game, Position, Sport } from '../types';

const SPORT_KEYS: Sport[] = ['nba', 'nfl'];
const DATES = Array.from({ length: 366 }, (_, i) => localDateKey(new Date(2026, 11, 28 + i)));

let nextId = 0;
const card = (pos: Position, price: number, score: number): Card => ({
  id: `c${nextId}`, playerId: `p${nextId++}`, name: 'Test', team: 'T', season: '2000',
  pos, games: 80, stats: {}, score, price,
});

describe('data', () => {
  it.each(SPORT_KEYS)('%s has enough unique, valid player-seasons', (sport) => {
    const pool = POOLS[sport];
    expect(pool.length).toBeGreaterThanOrEqual(100);
    expect(new Set(pool.map((p) => p.id)).size).toBe(pool.length);
    for (const p of pool) {
      expect(Object.keys(SPORTS[sport].cardMix)).toContain(p.pos);
      expect(p.score).toBeGreaterThan(SPORTS[sport].benchwarmer);
      expect(statLine(p).every((s) => !/NaN|undefined/.test(s.value))).toBe(true);
    }
  });

  it('leads every card with points or yards', () => {
    const lead = { PG: 'PTS', SG: 'PTS', SF: 'PTS', PF: 'PTS', C: 'PTS', QB: 'PASS YDS', RB: 'RUSH YDS', WR: 'REC YDS', TE: 'REC YDS' };
    for (const p of [...POOLS.nba, ...POOLS.nfl]) {
      expect(statLine(p)[0].label).toBe(lead[p.pos]);
      expect(statLine(p)[0].value).toMatch(/^[\d,.]+$/);
    }
  });

  it('scores NBA rows with the published formula', () => {
    for (const { stats: s, score } of POOLS.nba) {
      expect(score).toBeCloseTo(s.pts + 1.2 * s.reb + 1.5 * s.ast + 3 * s.stl + 3 * s.blk, 0);
      expect(Math.abs(score - (s.pts + 1.2 * s.reb + 1.5 * s.ast + 3 * s.stl + 3 * s.blk))).toBeLessThan(0.051);
    }
  });
});

describe('date', () => {
  it('uses the local calendar date', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDateKey(new Date(2026, 0, 6, 0, 0))).toBe('2026-01-06');
  });
});

describe('random', () => {
  it('never changes its sequence', () => {
    const rng = createRng('blindside');
    expect([rng(), rng(), rng()]).toMatchSnapshot();
  });
});

describe('daily puzzle', () => {
  it.each(SPORT_KEYS)('%s is valid for a full year', (sport) => {
    let bargains = 0;
    let traps = 0;
    for (const date of DATES) {
      const cards = buildPuzzle(sport, date, POOLS[sport]);
      expect(cards).toHaveLength(CARDS_PER_DAY);
      expect(new Set(cards.map((c) => c.playerId)).size).toBe(CARDS_PER_DAY);
      for (const [pos, count] of Object.entries(SPORTS[sport].cardMix)) {
        expect(count).toBeGreaterThanOrEqual(3);
        expect(cards.filter((c) => c.pos === pos)).toHaveLength(count);
      }
      for (const c of cards) {
        expect([1, 2, 3, 4, 5]).toContain(c.price);
        const tier = tierOf(sport, c);
        if (tier === 5 && c.price <= 3) bargains++;
        if (tier <= 2 && c.price >= 3) traps++;
      }
      const best = bestLineup(sport, cards);
      expect(best.slots.every((s) => s.card)).toBe(true);
    }
    expect(bargains / DATES.length).toBeGreaterThan(1);
    expect(traps / DATES.length).toBeGreaterThan(2);
  });

  it.each(SPORT_KEYS)('%s never repeats a player within the rotation and keeps prices fair', (sport) => {
    const lastSeen = new Map<string, number>();
    const prices = new Set<number>();
    DATES.forEach((date, day) => {
      const cards = buildPuzzle(sport, date, POOLS[sport]);
      expect(hasFairPrices(cards)).toBe(true);
      for (const c of cards) {
        expect(day - (lastSeen.get(c.playerId) ?? -Infinity)).toBeGreaterThanOrEqual(ROTATION_DAYS);
        lastSeen.set(c.playerId, day);
        prices.add(c.price);
      }
    });
    expect([...prices].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('is the same every time and differs by date', () => {
    const ids = (date: string) => buildPuzzle('nba', date, POOLS.nba).map((c) => `${c.id}$${c.price}`);
    expect(ids('2026-12-28')).toEqual(ids('2026-12-28'));
    expect(ids('2026-12-28')).not.toEqual(ids('2026-12-29'));
  });

  it('does not depend on the order of the data', () => {
    expect(buildPuzzle('nfl', '2026-12-28', [...POOLS.nfl].reverse())).toEqual(
      buildPuzzle('nfl', '2026-12-28', POOLS.nfl),
    );
  });
});

describe('drafting', () => {
  const play = (game: Game, moves: string) =>
    [...moves].reduce((g, m) => decide(g, m === 'd' ? 'draft' : 'pass'), game);

  it('fills slots, spends budget and ends when full', () => {
    const cards = [card('PG', 3, 30), card('SG', 3, 30), card('SF', 3, 30), card('PF', 3, 30), card('C', 3, 30), card('C', 1, 9)];
    const view = viewGame(play(newGame('nba', 'd', cards), 'ddddd'));
    expect(view).toMatchObject({ budget: 0, openSlots: 0, isOver: true, current: null });
  });

  it('blocks a filled position', () => {
    const game = play(newGame('nba', 'd', [card('PG', 1, 30), card('PG', 1, 30)]), 'd');
    expect(draftBlock(viewGame(game))).toBe('slot');
    expect(() => decide(game, 'draft')).toThrow();
  });

  it('allows two receivers but not three', () => {
    const wrs = [card('WR', 1, 100), card('WR', 1, 100), card('WR', 1, 100)];
    const one = play(newGame('nfl', 'd', wrs), 'd');
    expect(draftBlock(viewGame(one))).toBeNull();
    expect(draftBlock(viewGame(play(one, 'd')))).toBe('slot');
  });

  it('keeps $1 for every other open slot', () => {
    const cards = [card('PG', 5, 50), card('SG', 5, 50), card('SF', 4, 40), card('SF', 3, 30), card('PF', 1, 20), card('C', 1, 20)];
    const afterTwo = play(newGame('nba', 'd', cards), 'dd');
    expect(viewGame(afterTwo).maxSpend).toBe(3);
    expect(draftBlock(viewGame(afterTwo))).toBe('budget');
    expect(viewGame(play(afterTwo, 'pddd'))).toMatchObject({ budget: 0, isOver: true });
  });

  it('uses benchwarmers for empty slots', () => {
    const cards = [card('PG', 1, 30), card('PG', 1, 20)];
    const game = play(newGame('nba', 'd', cards), 'pp');
    expect(viewGame(game).isOver).toBe(true);
    expect(gameResult(game).score).toBe(5 * SPORTS.nba.benchwarmer);
    expect(() => decide(game, 'pass')).toThrow();
  });
});

describe('best lineup', () => {
  it('finds the known best under budget', () => {
    const cards = [
      card('PG', 5, 60), card('PG', 1, 20), card('SG', 5, 60), card('SG', 1, 50),
      card('SF', 5, 60), card('SF', 3, 30), card('PF', 1, 25), card('C', 1, 25),
    ];
    const best = bestLineup('nba', cards);
    expect(best.score).toBe(60 + 50 + 60 + 25 + 25);
  });

  it.each(SPORT_KEYS)('%s: no random playthrough beats it, and it can be drafted', (sport) => {
    const rng = createRng('playthrough');
    for (const date of DATES.slice(0, 40)) {
      const cards = buildPuzzle(sport, date, POOLS[sport]);
      const best = bestLineup(sport, cards);
      for (let n = 0; n < 25; n++) {
        let game = newGame(sport, date, cards);
        for (let v = viewGame(game); !v.isOver; v = viewGame(game)) {
          game = decide(game, !draftBlock(v) && rng() < 0.5 ? 'draft' : 'pass');
        }
        const view = viewGame(game);
        expect(view.budget).toBeGreaterThanOrEqual(view.openSlots);
        const result = gameResult(game);
        expect(result.score).toBeLessThanOrEqual(best.score);
        expect(result.percent === 100).toBe(result.score === best.score);
      }
      const wanted = new Set(best.slots.map((s) => s.card));
      let game = newGame(sport, date, cards);
      for (let v = viewGame(game); !v.isOver; v = viewGame(game)) {
        game = decide(game, wanted.has(v.current) ? 'draft' : 'pass');
      }
      expect(gameResult(game).percent).toBe(100);
    }
  });
});

function tierOf(sport: Sport, c: Card): number {
  return tiersFor(POOLS[sport], c.pos).findIndex((t) => t.some((p) => p.id === c.id)) + 1;
}

describe('streak', () => {
  it('counts days in a row and allows for today not being played yet', () => {
    const history = { '2026-12-30': 70, '2026-12-31': 80, '2027-01-01': 90 };
    expect(streakOf(history, '2027-01-01')).toEqual({ current: 3, best: 3, played: 3 });
    expect(streakOf(history, '2027-01-02').current).toBe(3);
    expect(streakOf(history, '2027-01-03')).toEqual({ current: 0, best: 3, played: 3 });
    expect(streakOf({ ...history, '2027-01-03': 50 }, '2027-01-03')).toEqual({ current: 1, best: 3, played: 4 });
    expect(streakOf({}, '2027-01-03')).toEqual({ current: 0, best: 0, played: 0 });
  });
});

describe('share', () => {
  it('shares the score without spoilers', () => {
    const cards = [card('PG', 2, 40), card('SG', 2, 10), card('SG', 2, 30), card('SF', 1, 30)].map((c) => ({ ...c, name: 'Secret' }));
    const game: Game = { sport: 'nba', date: '2026-12-28', cards, decisions: ['draft', 'draft', 'pass', 'pass'] };
    expect(shareText(game, 4)).toBe('blindside 🏀 Basketball, Dec 28\n🟧⬜⬛⬛⬛ 59%\n🔥 4 day streak');
    expect(shareText(game, 1)).not.toMatch(/streak|Secret/);
  });
});
