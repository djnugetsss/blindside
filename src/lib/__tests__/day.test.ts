import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { decide, viewGame } from '@/game/engine';
import type { Game } from '@/game/types';

import { loadGame, loadHistory, openGame, saveGame } from '../storage';
import { useToday } from '../use-today';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const finish = (game: Game) => {
  while (!viewGame(game).isOver) game = decide(game, 'pass');
  return game;
};

describe('saved games', () => {
  beforeEach(() => AsyncStorage.clear());

  it('resumes a half-finished game exactly where it was', async () => {
    const game = decide(await openGame('nba', '2026-12-28'), 'pass');
    await saveGame(game);
    expect(await openGame('nba', '2026-12-28')).toEqual(game);
  });

  it('gives no second try, even after the clock is turned back', async () => {
    const game = finish(await openGame('nba', '2026-12-28'));
    await saveGame(game);
    await openGame('nba', '2026-12-29');
    expect(await openGame('nba', '2026-12-28')).toEqual(game);
  });

  it('keeps basketball, football and each day apart', async () => {
    await saveGame(finish(await openGame('nba', '2026-12-28')));
    expect(await loadGame('nfl', '2026-12-28')).toBeNull();
    expect((await openGame('nba', '2026-12-29')).decisions).toEqual([]);
    expect(Object.keys(await loadHistory('nba'))).toEqual(['2026-12-28']);
    expect(await loadHistory('nfl')).toEqual({});
  });

  it('survives a damaged file', async () => {
    await AsyncStorage.setItem('blindside:v1:nba:2026-12-28', '{"cards":');
    expect((await openGame('nba', '2026-12-28')).cards).toHaveLength(15);
  });
});

describe('useToday', () => {
  let change: (state: AppStateStatus) => void;
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 28, 23, 59, 58) });
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, fn) => {
      change = fn as typeof change;
      return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
    });
  });
  afterEach(() => jest.useRealTimers());
  const pass = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });

  it('changes at midnight while the app is open, night after night', async () => {
    const { result } = await renderHook(() => useToday());
    await pass(1000);
    expect(result.current).toBe('2026-12-28');
    await pass(2000);
    expect(result.current).toBe('2026-12-29');
    await pass(24 * 3_600_000);
    expect(result.current).toBe('2026-12-30');
  });

  it('lets a game in play finish, but loads the new day on return', async () => {
    const { result } = await renderHook(() => useToday(true));
    await pass(60_000);
    await act(async () => { change('inactive'); change('active'); });
    expect(result.current).toBe('2026-12-28');
    await act(async () => { change('background'); change('active'); });
    expect(result.current).toBe('2026-12-29');
  });
});
