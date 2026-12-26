import {interpolate} from 'remotion';

export const PAL = {
  ink: '#141218',
  cream: '#F3E7CC',
  gold: '#F4C543',
  rust: '#E84A27',
  crimson: '#C2352B',
  emerald: '#2E6F5E',
  navy: '#203247',
  brick: '#9C4A32',
  brickDark: '#6E3022',
  steel: '#7D8894',
  steelDark: '#555E69',
  molasses: '#4A2410',
  molassesMid: '#6B3517',
  molassesHi: '#A5642E',
  skin: '#EDC09A',
  sea: '#2A4A5E',
  water: '#3A7CA5',
  waterHi: '#9BD0EA',
  fire: '#FF8A1F',
  flame: '#FFD23F',
  leaf: '#4E8A3E',
  leafDark: '#2F5E2A',
  sand: '#E3C07A',
  sandDark: '#C49A55',
  snow: '#F4F7FA',
  ice: '#BFE3F2',
  purple: '#6C4A8E',
  pink: '#E98AA8',
  white: '#FFFFFF',
  wood: '#8C5835',
  woodDark: '#5B3A24',
};

/** Named colours the episode JSON may use. Anything else falls back to navy. */
export const NAMED: Record<string, string> = {
  navy: PAL.navy,
  crimson: PAL.crimson,
  red: PAL.crimson,
  emerald: PAL.emerald,
  green: PAL.leaf,
  gold: PAL.gold,
  yellow: PAL.gold,
  rust: PAL.rust,
  orange: PAL.fire,
  brown: '#6B4A33',
  gray: PAL.steel,
  grey: PAL.steel,
  purple: PAL.purple,
  black: '#2A2830',
  white: '#F4F1EA',
  cream: PAL.cream,
  teal: '#2C7A7B',
  pink: PAL.pink,
  olive: '#6B7A3A',
  blue: PAL.water,
  khaki: '#B5A26A',
  molasses: PAL.molasses,
  water: PAL.water,
  mud: '#6E5233',
  milk: '#F2EFE6',
  beer: '#D9952B',
  lava: '#E2541F',
  wine: '#6E1F3A',
  honey: '#E0A526',
};

export const col = (name: string | undefined, fallback: string = PAL.navy): string => {
  if (!name) return fallback;
  if (name.startsWith('#')) return name;
  return NAMED[name.toLowerCase()] ?? fallback;
};

/** Light/dark text that reads on a given background colour. */
export const ink = (bg: string): string => {
  const h = bg.replace('#', '');
  if (h.length !== 6) return PAL.ink;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? PAL.ink : PAL.cream;
};

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const clamp01 = (v: number) => clamp(v, 0, 1);

/** A value that is either fixed or animates [from, to] (or [a, b, c]) across shot progress p∈[0,1]. */
export type Anim = number | number[];
export const av = (v: Anim | undefined, p: number, fallback: number): number => {
  if (v === undefined || v === null) return fallback;
  if (typeof v === 'number') return v;
  if (v.length === 0) return fallback;
  if (v.length === 1) return v[0];
  const xs = v.map((_, i) => i / (v.length - 1));
  return interpolate(p, xs, v, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
};

export const FONT = 'DejaVu Sans, sans-serif';

// Visual length: Devanagari vowel signs / viramas / nukta don't take their own column.
const MARKS = /[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962\u0963\u200C\u200D]/g;
export const vlen = (s: string) => s.replace(MARKS, '').length;
