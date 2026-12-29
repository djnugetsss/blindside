import AsyncStorage from '@react-native-async-storage/async-storage';

import { POOLS } from '@/data';
import { newGame, viewGame } from '@/game/engine';
import { buildPuzzle } from '@/game/puzzle';
import { gameResult } from '@/game/scoring';
import type { History } from '@/game/streak';
import type { Game, Sport } from '@/game/types';

const gameKey = (sport: Sport, date: string) => `blindside:v1:${sport}:${date}`;
const historyKey = (sport: Sport) => `blindside:v1:${sport}:history`;

/** Damaged data reads as missing, so one bad file can't lock a player out for good. */
function parse<T>(raw: string | null, valid: (value: T) => boolean): T | null {
  try {
    const value = raw ? (JSON.parse(raw) as T) : null;
    return value && valid(value) ? value : null;
  } catch {
    return null;
  }
}

export async function loadGame(sport: Sport, date: string): Promise<Game | null> {
  const raw = await AsyncStorage.getItem(gameKey(sport, date));
  return parse<Game>(raw, (g) => Array.isArray(g.cards) && Array.isArray(g.decisions));
}

export async function loadHistory(sport: Sport): Promise<History> {
  return parse<History>(await AsyncStorage.getItem(historyKey(sport)), (h) => typeof h === 'object') ?? {};
}

/**
 * Saves under the game's own sport and date. Old days are kept on purpose: without them,
 * turning the phone's clock back would give a second try.
 */
export async function saveGame(game: Game): Promise<void> {
  const entries: [string, string][] = [[gameKey(game.sport, game.date), JSON.stringify(game)]];
  if (viewGame(game).isOver) {
    const history = await loadHistory(game.sport);
    entries.push([historyKey(game.sport), JSON.stringify({ ...history, [game.date]: gameResult(game).percent })]);
  }
  await AsyncStorage.multiSet(entries);
}

/** Resumes the day's one attempt, or starts it. */
export async function openGame(sport: Sport, date: string): Promise<Game> {
  const saved = await loadGame(sport, date);
  if (saved) return saved;
  const game = newGame(sport, date, buildPuzzle(sport, date, POOLS[sport]));
  await saveGame(game);
  return game;
}
