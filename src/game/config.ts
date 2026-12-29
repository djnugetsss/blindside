import type { Position, Sport } from './types';

export const BUDGET = 15;
export const CARDS_PER_DAY = 15;
export const MIN_PRICE = 1;
export const MAX_PRICE = 5;

type SportConfig = {
  label: string;
  slots: Position[];
  /** How many of the day's 15 cards are at each position. */
  cardMix: Partial<Record<Position, number>>;
  /** Score of an unfilled slot. Below every player in the data. */
  benchwarmer: number;
};

export const SPORTS: Record<Sport, SportConfig> = {
  nba: {
    label: 'Basketball',
    slots: ['PG', 'SG', 'SF', 'PF', 'C'],
    cardMix: { PG: 3, SG: 3, SF: 3, PF: 3, C: 3 },
    benchwarmer: 5,
  },
  nfl: {
    label: 'Football',
    slots: ['QB', 'RB', 'WR', 'WR', 'TE'],
    cardMix: { QB: 3, RB: 4, WR: 5, TE: 3 },
    benchwarmer: 25,
  },
};
