import { dayNumber } from './date';

/** One sport's finished days: date key to percent. */
export type History = Record<string, number>;

export type Streak = { current: number; best: number; played: number };

/** Days finished in a row. Today doesn't break a streak until it is over. */
export function streakOf(history: History, today: string): Streak {
  const days = Object.keys(history).map(dayNumber).sort((a, b) => a - b);
  const done = new Set(days);
  let day = dayNumber(today);
  if (!done.has(day)) day--;
  let current = 0;
  while (done.has(day--)) current++;

  let best = 0;
  let run = 0;
  days.forEach((d, i) => {
    run = i > 0 && d === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return { current, best, played: days.length };
}
