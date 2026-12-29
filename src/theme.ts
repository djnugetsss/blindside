/** Design tokens. Every color, size and font in the UI comes from here. */
export const colors = {
  background: '#FBFBFB',
  surface: '#FFFFFF',
  border: '#D8D8D8',
  track: '#F1F1F2',
  text: '#111111',
  textMuted: '#5F5F63',
  primary: '#FF9900',
  primarySoft: '#FFC369',
  accent: '#ED532C',
  accentSoft: '#FF8585',
  onColor: '#111111',
  flame: '#FFE585',
  mystery: '#111111',
  onMystery: '#FFFFFF',
} as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 10, md: 18, pill: 999 } as const;

export const stroke = { thin: 1, bold: 2 } as const;

export const size = { touch: 44, button: 60, slot: 56, budget: 60, hint: 24, mystery: 30 } as const;

/** Window heights: iPhone SE is below compact, Pro and Pro Max are above tall. */
export const COMPACT_HEIGHT = 720;
export const TALL_HEIGHT = 860;

/** Milliseconds. Input is locked only while a card leaves, or for one scene. */
export const motion = { enter: 480, fly: 360, pass: 220, scene: 1100, reveal: 430, count: 900, celebrate: 2600 } as const;

export const fonts = {
  regular: 'PTSans_400Regular',
  bold: 'PTSans_700Bold',
  logo: 'PlaywriteDEGrund_400Regular',
} as const;

const bold = (fontSize: number, lineHeight: number) => ({ fontFamily: fonts.bold, fontSize, lineHeight });
const regular = (fontSize: number, lineHeight: number) => ({ fontFamily: fonts.regular, fontSize, lineHeight });
const logo = (fontSize: number, lineHeight: number) => ({ fontFamily: fonts.logo, fontSize, lineHeight });

export const type = {
  score: bold(120, 136),
  hero: bold(80, 84),
  title: bold(34, 40),
  heading: bold(22, 28),
  label: bold(17, 22),
  body: regular(17, 24),
  caption: regular(14, 18),
  logo: logo(34, 68),
  note: logo(15, 32),
} as const;

/** Smaller sizes for short screens. Anything not listed stays the same. */
export const compactType: Partial<Record<keyof typeof type, { fontSize: number; lineHeight: number }>> = {
  score: { fontSize: 96, lineHeight: 110 },
  hero: { fontSize: 56, lineHeight: 60 },
  title: { fontSize: 28, lineHeight: 34 },
  heading: { fontSize: 20, lineHeight: 24 },
  logo: { fontSize: 28, lineHeight: 54 },
};

/** Larger sizes that use the extra room on tall screens. */
export const tallType: typeof compactType = {
  hero: { fontSize: 108, lineHeight: 114 },
  title: { fontSize: 38, lineHeight: 44 },
};
