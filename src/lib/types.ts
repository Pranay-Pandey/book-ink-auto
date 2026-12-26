import type {Anim} from './pal';
import type {EffectSpec} from './effects';
import type {PersonLook} from './characters';
import type {SubSpan} from './ui';

export type Slot = 'far-left' | 'left' | 'center-left' | 'center' | 'center-right' | 'right' | 'far-right';
export type Depth = 'front' | 'mid' | 'back';

type Placed = {
  x?: Anim | Slot; // px (0..1080), a slot name, or [from, to] to move across the shot
  depth?: Depth;
  size?: number; // multiplier on top of the depth scale
  lift?: Anim; // px above the ground (for flying things)
  enter?: 'pop' | 'left' | 'right' | 'drop' | 'none';
  clause?: number; // appear when this clause (0-based) starts
  until?: number; // disappear when this clause starts
  flip?: boolean;
};

export type ActorSpec = Placed & {
  type: 'person' | 'animal';
  kind?: string; // animal kind
  mood?: string;
  look?: PersonLook;
  color?: string; // animal colour
};

export type PropSpec = Placed & {
  kind: string;
  state?: string;
  label?: string;
  color?: string;
  color2?: string;
};

export type StatSpec = {l1: string; l2?: string; color?: string; clause?: number};
export type BannerSpec = {text: string; color?: string};

export type ClauseSpec = {spoken: string; caption: string; gap?: number};

export type ShotSpec = {
  id: string;
  clauses: ClauseSpec[];
  pauseAfter?: number;
  backdrop: {kind: string; mode?: string};
  actors?: ActorSpec[];
  props?: PropSpec[];
  effects?: (EffectSpec & {clause?: number})[];
  banner?: BannerSpec;
  stat?: StatSpec | StatSpec[];
  camera?: 'calm' | 'shake' | 'zoom' | 'push';
  image?: string; // Wikimedia Commons search hint for an archival picture
};

export type CoverSpec = {
  lines: {t: string; color?: string}[];
  pill: string;
  pillColor?: string;
  backdrop: {kind: string; mode?: string};
  actors?: ActorSpec[];
  props?: PropSpec[];
  effects?: EffectSpec[];
};

export type EpisodeSpec = {
  number: number;
  slug: string;
  title: string;
  cover: CoverSpec;
  caption: string;
  hashtags: string[];
  sources?: string[];
  wiki?: string[]; // English Wikipedia article titles (source of archival pictures)
  shots: ShotSpec[];
};

export type TimedShot = {id: string; from: number; to: number; speechFrom: number; speechTo: number; clauseStarts: number[]; subs: SubSpan[]};

/** Archival picture prepared by scripts/fetch_images.py (files under public/). */
export type ShotImage = {src: string; bg: string; w: number; h: number; layout: 'card' | 'full'; label?: string};
