import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { viewGame } from '@/game/engine';
import type { Card, Game } from '@/game/types';
import { motion } from '@/theme';

import { Draft } from '../draft';
import { Results } from '../results';

let mockReduce = false;
type MockAnim = { ms: number; done?: (finished: boolean) => void };

// Reanimated has no native side in Jest. Here an animation is a timer: it jumps to its end value when due.
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (fn: (...a: unknown[]) => void, ...args: unknown[]) => fn(...args) }));
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual('react-native');
  const run = (a: unknown) => {
    const anim = a as MockAnim;
    if (anim && typeof anim === 'object' && 'ms' in anim && anim.done) setTimeout(() => anim.done!(true), anim.ms);
  };
  const box = { get: () => 0, set: run };
  const anim = (_: unknown, o?: { duration?: number }, done?: MockAnim['done']) => ({ ms: o?.duration ?? 0, done });
  const ease = () => (x: number) => x;
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (c: unknown) => c },
    Easing: { linear: 0, quad: 0, cubic: 0, in: ease, inOut: ease, bezier: ease },
    Extrapolation: { CLAMP: 'clamp' },
    FadeIn: { duration: () => undefined },
    interpolate: () => 0,
    isSharedValue: () => false,
    useReducedMotion: () => mockReduce,
    useSharedValue: () => jest.requireActual('react').useState(box)[0],
    useAnimatedStyle: () => ({}),
    withDelay: (_: number, a: unknown) => a,
    withSequence: (...a: unknown[]) => a.at(-1),
    withSpring: anim,
    withTiming: anim,
  };
});

const card = (i: number, pos: Card['pos'], price: number): Card => ({
  id: `c${i}`, playerId: `p${i}`, name: `Secret Name${i}`, team: 'ZZZ', season: '1999-00', pos, games: 82, price,
  stats: { pts: 20 + i, reb: 5, ast: 5, stl: 1, blk: 1 }, score: 40,
});
const gameWith = (...cards: Card[]): Game => ({ sport: 'nba', date: '2026-12-28', cards, decisions: [] });
const cheap = gameWith(card(1, 'PG', 2), card(2, 'PG', 1), card(3, 'C', 5), card(4, 'SG', 1));
const pricey = gameWith(card(1, 'PG', 4), card(2, 'SG', 1), card(3, 'C', 1));

async function mount(game: Game) {
  const onDecide = jest.fn();
  const onFinished = jest.fn();
  await render(<GestureHandlerRootView><Draft game={game} onDecide={onDecide} onFinished={onFinished} /></GestureHandlerRootView>);
  const decisions = () => onDecide.mock.lastCall?.[0].decisions;
  return { onDecide, onFinished, decisions };
}
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });
const swipe = (translationX: number) => act(async () => {
  fireGestureHandler(getByGestureTestId('swipe-card'), [
    { state: State.BEGAN, translationX: 0 },
    { state: State.ACTIVE, translationX },
    { state: State.END, translationX },
  ] as never);
});

beforeEach(() => {
  mockReduce = false;
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

it('drafts on a right swipe, passes on a left swipe and ignores a short one', async () => {
  const { onDecide, decisions } = await mount(cheap);
  await swipe(60);
  expect(onDecide).not.toHaveBeenCalled();
  await swipe(300);
  expect(decisions()).toEqual(['draft']);
  await wait(motion.fly);
  await swipe(-300);
  expect(decisions()).toEqual(['draft', 'pass']);
});

it('saves at once and counts a double tap once', async () => {
  const { onDecide, decisions } = await mount(cheap);
  await press('draft');
  await press('draft');
  await press('pass');
  expect(onDecide).toHaveBeenCalledTimes(1);
  expect(decisions()).toEqual(['draft']);
});

it('blocks a filled slot by swipe and button but still allows a pass', async () => {
  const { onDecide, decisions } = await mount({ ...cheap, decisions: ['draft'] });
  await swipe(300);
  await press('draft');
  expect(onDecide).not.toHaveBeenCalled();
  await press('pass');
  expect(decisions()).toEqual(['draft', 'pass']);
});

it('plays the scene for $4 and up only, and can skip it', async () => {
  await mount(cheap);
  await press('draft');
  expect(screen.queryByTestId('skip')).toBeNull();
  await screen.unmount();

  const { decisions } = await mount(pricey);
  await press('draft');
  await wait(motion.fly);
  await press('skip');
  expect(screen.queryByTestId('skip')).toBeNull();
  await press('pass');
  expect(decisions()).toEqual(['draft', 'pass']);
});

it('never locks input for more than 1.2 seconds', async () => {
  expect(Math.max(motion.fly, motion.pass, motion.scene)).toBeLessThan(1200);
  const { decisions } = await mount(pricey);
  await press('draft');
  await wait(1199);
  await press('pass');
  expect(decisions()).toEqual(['draft', 'pass']);
});

it('skips the flight and the scene with Reduce Motion', async () => {
  mockReduce = true;
  const { decisions } = await mount(pricey);
  await press('draft');
  expect(screen.queryByTestId('skip')).toBeNull();
  await press('pass');
  expect(decisions()).toEqual(['draft', 'pass']);
});

it('finishes once, after the last animation', async () => {
  const { onFinished, decisions } = await mount(gameWith(card(1, 'PG', 4)));
  await press('draft');
  expect(viewGame({ ...pricey, cards: [pricey.cards[0]], decisions: decisions() }).isOver).toBe(true);
  expect(onFinished).not.toHaveBeenCalled();
  await wait(motion.scene);
  expect(onFinished).toHaveBeenCalledTimes(1);
});

it('shows points at once on every card', async () => {
  await mount(cheap);
  expect(screen.getByText('21.0')).toBeTruthy();
  expect(screen.getByText(/^PTS/)).toBeTruthy();
});

it('never shows the name, team or season while drafting', async () => {
  await mount(cheap);
  expect(JSON.stringify(screen.toJSON())).not.toMatch(/Secret|ZZZ|1999/);
});

describe('results', () => {
  const streak = { current: 3, best: 8, played: 20 };
  const over: Game = { ...cheap, decisions: ['draft', 'pass', 'draft', 'draft'] };
  const names = () => new Set(JSON.stringify(screen.toJSON()).match(/Secret Name\d|Benchwarmer/g)).size;

  it('reveals names one at a time, then the percentage', async () => {
    await render(<Results game={over} reveal streak={streak} />);
    expect(names()).toBe(0);
    expect(screen.getByText('??')).toBeTruthy();
    await wait(motion.reveal * 1.5);
    expect(names()).toBe(1);
    await act(async () => { fireEvent(screen.getByText('Your lineup'), 'touchStart'); });
    expect(screen.queryByText('??')).toBeNull();
    expect(screen.getByText('Best lineup')).toBeTruthy();
  });

  it('shows everything at once when reopened or with Reduce Motion', async () => {
    await render(<Results game={over} reveal={false} streak={streak} />);
    expect(screen.getByText('Best lineup')).toBeTruthy();
    await screen.unmount();
    mockReduce = true;
    await render(<Results game={over} reveal streak={streak} />);
    expect(screen.getByText('Best lineup')).toBeTruthy();
  });
});
