import { POOLS } from '@/data';

import { localDateKey } from '../date';
import { buildPuzzle } from '../puzzle';
import type { Sport } from '../types';
import { averagePercent, compareOnly, takeEverything, valueShopper } from '../testing/strategies';

const DATES = Array.from({ length: 300 }, (_, i) => localDateKey(new Date(2026, 11, 29 + i)));

it.each(['nba', 'nfl'] as Sport[])('%s rewards judgment over 300 days', (sport) => {
  const days = DATES.map((date) => buildPuzzle(sport, date, POOLS[sport]));
  const all = averagePercent(sport, days, takeEverything);
  const value = averagePercent(sport, days, valueShopper);
  const compare = averagePercent(sport, days, compareOnly);
  process.stdout.write(`${sport}: take everything ${all.toFixed(1)}%, value ${value.toFixed(1)}%, no outside knowledge ${compare.toFixed(1)}%\n`);
  expect(all).toBeGreaterThan(61);
  expect(all).toBeLessThan(69);
  expect(value - all).toBeGreaterThanOrEqual(15);
});
