import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

/** Original drawings. Every piece is a still picture; motion comes from moving the view around it. */
type Art = { size: number };
const ink = { stroke: colors.onColor, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

export function Basketball({ size }: Art) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={47} fill={colors.primary} />
      <G {...ink} strokeWidth={3.5}>
        <Path d="M50 3V97M3 50H97M17 17Q44 50 17 83M83 17Q56 50 83 83" />
        <Circle cx={50} cy={50} r={47} />
      </G>
      <Path d="M25 21Q32 13 42 11" stroke={colors.surface} strokeWidth={5} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export function Football({ size }: Art) {
  return (
    <Svg width={size} height={size * 0.64} viewBox="0 0 100 64">
      <Path d="M3 32C20 -3 80 -3 97 32C80 67 20 67 3 32Z" fill={colors.accent} />
      <Path d="M21 11.5Q29 32 21 52.5L13 45Q19 32 13 19ZM79 11.5Q71 32 79 52.5L87 45Q81 32 87 19Z" fill={colors.surface} />
      <Path d="M34 32H66M39 26V38M46 26V38M54 26V38M61 26V38" stroke={colors.surface} strokeWidth={3} strokeLinecap="round" />
      <Path d="M3 32C20 -3 80 -3 97 32C80 67 20 67 3 32Z" {...ink} strokeWidth={3.5} />
    </Svg>
  );
}

export function Flame({ size }: Art) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 100 120">
      <Path d="M52 3C58 28 91 42 91 78C91 103 72 117 50 117C28 117 9 103 9 78C9 58 24 50 25 30C35 36 40 44 42 53C50 40 55 22 52 3Z" fill={colors.accent} />
      <Path d="M54 36C58 52 77 62 77 84C77 101 65 112 50 112C35 112 23 101 23 84C23 72 31 66 33 55C40 60 43 66 45 72C51 62 55 50 54 36Z" fill={colors.primary} />
      <Path d="M51 66C54 76 64 81 64 93C64 103 58 109 50 109C42 109 36 103 36 93C36 86 41 82 42 76C45 78 47 81 48 85C51 80 52 73 51 66Z" fill={colors.flame} />
    </Svg>
  );
}

/** Backboard and the back half of the rim. */
export function Backboard({ size }: Art) {
  return (
    <Svg width={size} height={size * 0.7} viewBox="0 0 200 140">
      <Rect x={4} y={4} width={192} height={112} rx={10} fill={colors.surface} stroke={colors.onColor} strokeWidth={5} />
      <Rect x={68} y={44} width={64} height={48} stroke={colors.accent} strokeWidth={6} fill="none" />
      <Path d="M56 118Q100 98 144 118" {...ink} strokeWidth={6} />
    </Svg>
  );
}

/** Net and the front half of the rim, drawn over the ball. */
export function Net({ size }: Art) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M8 12L26 88M28 18L38 90M50 20V90M72 18L62 90M92 12L74 88M12 34L50 56L88 34M18 60L50 80L82 60" stroke={colors.onColor} strokeWidth={3} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

export function Rim({ size }: Art) {
  return (
    <Svg width={size} height={size * 0.22} viewBox="0 0 100 22">
      <Path d="M5 6Q50 26 95 6" stroke={colors.onColor} strokeWidth={11} strokeLinecap="round" fill="none" />
      <Path d="M5 6Q50 26 95 6" stroke={colors.accent} strokeWidth={6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** A big cartoon glove and sleeve, reaching down from the top. */
/** The arm runs well past the top so its end never shows. */
export function Glove({ size }: Art) {
  return (
    <Svg width={size} height={size * 4} viewBox="0 -240 100 400">
      <Path d="M34 -250H70V84H34Z" fill={colors.accentSoft} stroke={colors.onColor} strokeWidth={4} />
      <Path d="M22 96C22 80 34 78 52 78C70 78 82 82 82 98V128C82 137 70 138 69 128V136C69 146 56 146 55 136V139C55 149 42 149 41 138V132C40 141 28 140 27 130L25 116C16 118 7 111 11 102C13 97 18 95 22 96Z" fill={colors.surface} stroke={colors.onColor} strokeWidth={4} strokeLinejoin="round" />
      <Path d="M41 114V130M55 114V134M69 114V130" stroke={colors.onColor} strokeWidth={3} strokeLinecap="round" />
      <Rect x={28} y={70} width={48} height={14} rx={7} fill={colors.primary} stroke={colors.onColor} strokeWidth={4} />
    </Svg>
  );
}

export function Goalpost({ size }: Art) {
  const d = 'M100 196V120M22 120H178M22 120V8M178 120V8';
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Ellipse cx={100} cy={194} rx={34} ry={5} fill={colors.border} />
      <Path d={d} stroke={colors.onColor} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={d} stroke={colors.flame} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Comic impact lines. */
export function Burst({ size }: Art) {
  const lines = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    const r = i % 2 ? 40 : 48;
    return `M${50 + x * 28} ${50 + y * 28}L${50 + x * r} ${50 + y * r}`;
  }).join('');
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={lines} stroke={colors.onColor} strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}
