import React from 'react';
import {PAL, col} from './pal';

export const MOODS = ['happy', 'shock', 'run', 'walk', 'dance', 'sad', 'angry', 'think', 'point', 'cheer', 'stuck', 'sleep'] as const;
export type Mood = (typeof MOODS)[number];
export const HATS = ['none', 'flat', 'top', 'bowler', 'military', 'crown', 'helmet', 'turban', 'bonnet', 'cowboy', 'chef', 'tricorn', 'hood'] as const;
export const HAIRS = ['short', 'long', 'bald', 'bun', 'curly'] as const;
export const BODIES = ['coat', 'dress', 'uniform', 'robe', 'suit'] as const;
export const FACIALS = ['none', 'mustache', 'beard'] as const;
export const SKINS: Record<string, [string, string]> = {
  light: ['#F1CDA8', '#D9A77E'],
  medium: ['#DDAA7A', '#BF8A5C'],
  tan: ['#C68A5A', '#A26C42'],
  dark: ['#8A5A3A', '#6B4329'],
};

export type PersonLook = {
  coat?: string;
  pants?: string;
  body?: string;
  hat?: string;
  hatColor?: string;
  hair?: string;
  hairColor?: string;
  facial?: string;
  skin?: string;
};

const has = <T extends string>(list: readonly T[], v: string | undefined, d: T): T => ((list as readonly string[]).includes(v ?? '') ? (v as T) : d);

const Arm: React.FC<{d: string; c: string; hand: [number, number]; skin: string}> = ({d, c, hand, skin}) => (
  <>
    <path d={d} fill="none" stroke={PAL.ink} strokeWidth={30} strokeLinecap="round" />
    <path d={d} fill="none" stroke={c} strokeWidth={17} strokeLinecap="round" />
    <circle cx={hand[0]} cy={hand[1]} r={16} fill={skin} stroke={PAL.ink} strokeWidth={6} />
  </>
);

const Hat: React.FC<{kind: string; c: string}> = ({kind, c}) => {
  switch (kind) {
    case 'flat':
      return (
        <>
          <path d="M -54 -240 C -54 -284, 54 -284, 54 -240 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />
          <path d="M 20 -246 Q 80 -246, 84 -232 L 30 -232 Z" fill={c} stroke={PAL.ink} strokeWidth={7} />
        </>
      );
    case 'top':
      return (
        <>
          <rect x={-40} y={-350} width={80} height={110} rx={6} fill={c} stroke={PAL.ink} strokeWidth={9} />
          <rect x={-40} y={-272} width={80} height={16} fill={PAL.crimson} />
          <rect x={-66} y={-248} width={132} height={16} rx={8} fill={c} stroke={PAL.ink} strokeWidth={8} />
        </>
      );
    case 'bowler':
      return (
        <>
          <path d="M -46 -242 C -46 -310, 46 -310, 46 -242 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />
          <rect x={-66} y={-250} width={132} height={14} rx={7} fill={c} stroke={PAL.ink} strokeWidth={8} />
        </>
      );
    case 'military':
      return (
        <>
          <path d="M -50 -244 L -44 -300 L 44 -300 L 50 -244 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />
          <circle cx={0} cy={-276} r={11} fill={PAL.gold} stroke={PAL.ink} strokeWidth={4} />
          <path d="M -54 -244 Q 0 -226 54 -244 L 60 -236 Q 0 -214 -60 -236 Z" fill={PAL.ink} />
        </>
      );
    case 'crown':
      return (
        <>
          <path d="M -50 -240 L -56 -310 L -28 -276 L 0 -320 L 28 -276 L 56 -310 L 50 -240 Z" fill={PAL.gold} stroke={PAL.ink} strokeWidth={9} strokeLinejoin="round" />
          <circle cx={0} cy={-262} r={9} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={4} />
        </>
      );
    case 'helmet':
      return (
        <>
          <path d="M -58 -232 C -58 -310, 58 -310, 58 -232 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />
          <rect x={-70} y={-240} width={140} height={14} rx={7} fill={c} stroke={PAL.ink} strokeWidth={7} />
        </>
      );
    case 'turban':
      return (
        <>
          <path d="M -56 -226 C -70 -300, 70 -300, 56 -226 Q 0 -246 -56 -226 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />
          <path d="M -50 -250 Q 0 -280 50 -250 M -46 -270 Q 0 -296 46 -270" fill="none" stroke={PAL.ink} strokeWidth={4} opacity={0.5} />
          <circle cx={0} cy={-262} r={9} fill={PAL.gold} stroke={PAL.ink} strokeWidth={4} />
        </>
      );
    case 'bonnet':
      return (
        <>
          <path d="M -66 -200 C -80 -300, 80 -300, 66 -200 L 52 -206 C 52 -262, -52 -262, -52 -206 Z" fill={c} stroke={PAL.ink} strokeWidth={8} />
          <path d="M -50 -180 L -30 -150 M 50 -180 L 30 -150" stroke={c} strokeWidth={8} />
        </>
      );
    case 'cowboy':
      return (
        <>
          <path d="M -40 -244 C -44 -300, 44 -300, 40 -244 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />
          <path d="M -96 -250 Q -60 -228 0 -236 Q 60 -228 96 -250 Q 80 -226 0 -222 Q -80 -226 -96 -250 Z" fill={c} stroke={PAL.ink} strokeWidth={8} />
        </>
      );
    case 'chef':
      return (
        <>
          <rect x={-40} y={-276} width={80} height={40} fill={PAL.white} stroke={PAL.ink} strokeWidth={8} />
          <circle cx={-30} cy={-296} r={30} fill={PAL.white} stroke={PAL.ink} strokeWidth={8} />
          <circle cx={30} cy={-296} r={30} fill={PAL.white} stroke={PAL.ink} strokeWidth={8} />
          <circle cx={0} cy={-318} r={34} fill={PAL.white} stroke={PAL.ink} strokeWidth={8} />
        </>
      );
    case 'tricorn':
      return (
        <path d="M -80 -236 Q -60 -310 0 -296 Q 60 -310 80 -236 Q 0 -262 -80 -236 Z" fill={c} stroke={PAL.ink} strokeWidth={9} strokeLinejoin="round" />
      );
    case 'hood':
      return <path d="M -64 -150 C -84 -300, 84 -300, 64 -150 L 50 -160 C 56 -250, -56 -250, -50 -160 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />;
    default:
      return null;
  }
};

export const Person: React.FC<{frame: number; mood?: string; look?: PersonLook; flip?: boolean; seed?: number}> = ({frame, mood: m0, look = {}, flip = false, seed = 0}) => {
  const mood = has(MOODS, m0, 'happy');
  const coat = col(look.coat, PAL.navy);
  const pants = col(look.pants, '#3B3440');
  const body = has(BODIES, look.body, 'coat');
  const hatKind = has(HATS, look.hat, 'none');
  const hatC = col(look.hatColor, '#5E4E3C');
  const hair = has(HAIRS, look.hair, 'short');
  const hairC = col(look.hairColor, '#4A3020');
  const facial = has(FACIALS, look.facial, 'none');
  const [skin, skinD] = SKINS[look.skin ?? 'light'] ?? SKINS.light;

  const f = frame + seed * 17;
  const danceSide = Math.sin(f * 0.32);
  const moving = mood === 'run' || mood === 'walk';
  const bob = mood === 'dance' ? Math.abs(Math.sin(f * 0.32)) * -16 : mood === 'run' ? Math.abs(Math.sin(f * 0.5)) * -18 : mood === 'walk' ? Math.abs(Math.sin(f * 0.25)) * -8 : mood === 'cheer' ? Math.abs(Math.sin(f * 0.3)) * -14 : Math.sin(f * 0.1) * 4;
  const shiver = mood === 'shock' ? Math.sin(f * 1.6) * 3 : 0;
  const blink = f % 90 < 4;
  const legSwing = mood === 'dance' ? Math.max(0, danceSide) * 30 : mood === 'run' ? Math.sin(f * 0.5) * 28 : mood === 'walk' ? Math.sin(f * 0.25) * 16 : 0;
  const longCoat = body === 'dress' || body === 'robe';
  const tilt = mood === 'dance' ? danceSide * 9 : 0;

  const shocked = mood === 'shock' || mood === 'run' || mood === 'stuck';
  const armsUp = mood === 'shock' || mood === 'stuck' || mood === 'cheer';

  return (
    <svg width={500} height={740} viewBox="-250 -460 500 740" style={{transform: `translate(${shiver}px, ${bob}px) scaleX(${flip ? -1 : 1})`, overflow: 'visible'}}>
      <ellipse cx={0} cy={262} rx={110} ry={18} fill="rgba(20,18,24,0.3)" />
      <g transform={`rotate(${tilt}, 0, 250)`}>
      {/* legs */}
      <g transform={`rotate(${legSwing}, -30, 110)`}>
        <path d="M -48 110 L -52 248 L -12 248 L -14 110 Z" fill={pants} stroke={PAL.ink} strokeWidth={9} />
        <path d="M -56 236 L -6 236 L -4 252 L -60 252 Z" fill={PAL.ink} />
      </g>
      <g transform={`rotate(${-legSwing}, 30, 110)`}>
        <path d="M 14 110 L 12 248 L 52 248 L 48 110 Z" fill={pants} stroke={PAL.ink} strokeWidth={9} />
        <path d="M 6 236 L 58 236 L 60 252 L 4 252 Z" fill={PAL.ink} />
      </g>
      {/* hair behind (long) */}
      {hair === 'long' && <path d="M -58 -236 C -70 -150, -66 -110, -40 -100 L 40 -100 C 66 -110, 70 -150, 58 -236 Z" fill={hairC} stroke={PAL.ink} strokeWidth={8} />}
      {/* torso */}
      {longCoat ? (
        <path d="M -72 -128 C -96 -20, -120 120, -128 210 L 128 210 C 120 120, 96 -20, 72 -128 C 32 -144, -32 -144, -72 -128 Z" fill={coat} stroke={PAL.ink} strokeWidth={11} />
      ) : (
        <path d="M -72 -128 C -86 -40, -82 60, -70 150 L 70 150 C 82 60, 86 -40, 72 -128 C 32 -144, -32 -144, -72 -128 Z" fill={coat} stroke={PAL.ink} strokeWidth={11} />
      )}
      {body === 'coat' && (
        <>
          <path d="M 0 -132 L 0 150" stroke={PAL.ink} strokeWidth={5} />
          {[-60, -10, 40].map((y) => (
            <circle key={y} cx={14} cy={y} r={7} fill={PAL.gold} stroke={PAL.ink} strokeWidth={3} />
          ))}
          <path d="M -40 -136 L 0 -96 L 40 -136" fill={PAL.cream} stroke={PAL.ink} strokeWidth={6} />
        </>
      )}
      {body === 'suit' && (
        <>
          <path d="M -40 -136 L 0 -60 L 40 -136" fill={PAL.white} stroke={PAL.ink} strokeWidth={6} />
          <path d="M -8 -110 L 8 -110 L 12 -40 L 0 -24 L -12 -40 Z" fill={PAL.crimson} stroke={PAL.ink} strokeWidth={4} />
        </>
      )}
      {body === 'uniform' && (
        <>
          <path d="M -70 -60 L 70 -60" stroke={PAL.gold} strokeWidth={8} opacity={0.0} />
          <rect x={-72} y={60} width={144} height={22} fill={PAL.ink} />
          <rect x={-14} y={56} width={28} height={30} fill={PAL.gold} stroke={PAL.ink} strokeWidth={4} />
          {[-80, -40, 0].map((y) => (
            <circle key={y} cx={0} cy={y} r={7} fill={PAL.gold} stroke={PAL.ink} strokeWidth={3} />
          ))}
          <rect x={-86} y={-134} width={44} height={16} rx={6} fill={PAL.gold} stroke={PAL.ink} strokeWidth={4} />
          <rect x={42} y={-134} width={44} height={16} rx={6} fill={PAL.gold} stroke={PAL.ink} strokeWidth={4} />
        </>
      )}
      {body === 'dress' && <path d="M -60 -40 Q 0 -20 60 -40" fill="none" stroke={PAL.cream} strokeWidth={10} />}
      {body === 'robe' && <path d="M -30 -134 L 0 210 M 30 -134 L 0 210" stroke={PAL.gold} strokeWidth={6} opacity={0.8} />}
      {/* arms */}
      {armsUp ? (
        <>
          <Arm d="M -68 -116 C -120 -160, -130 -220, -110 -270" c={coat} hand={[-108, -282]} skin={skin} />
          <Arm d="M 68 -116 C 120 -160, 130 -220, 110 -270" c={coat} hand={[108, -282]} skin={skin} />
        </>
      ) : mood === 'dance' ? (
        danceSide > 0 ? (
          <>
            <Arm d="M -68 -116 C -120 -160, -130 -220, -110 -270" c={coat} hand={[-108, -282]} skin={skin} />
            <Arm d="M 68 -116 C 120 -90, 150 -60, 170 -20" c={coat} hand={[174, -12]} skin={skin} />
          </>
        ) : (
          <>
            <Arm d="M -68 -116 C -120 -90, -150 -60, -170 -20" c={coat} hand={[-174, -12]} skin={skin} />
            <Arm d="M 68 -116 C 120 -160, 130 -220, 110 -270" c={coat} hand={[108, -282]} skin={skin} />
          </>
        )
      ) : mood === 'point' ? (
        <>
          <Arm d="M -68 -116 C -104 -70, -100 -10, -84 20" c={coat} hand={[-84, 26]} skin={skin} />
          <Arm d="M 68 -116 C 120 -120, 170 -130, 210 -140" c={coat} hand={[222, -142]} skin={skin} />
        </>
      ) : mood === 'think' ? (
        <>
          <Arm d="M -68 -116 C -104 -70, -100 -10, -84 20" c={coat} hand={[-84, 26]} skin={skin} />
          <Arm d="M 68 -116 C 110 -60, 60 -60, 30 -150" c={coat} hand={[26, -158]} skin={skin} />
        </>
      ) : moving ? (
        <>
          <Arm d={`M -68 -116 C -104 -70, -100 -10, ${-60 - legSwing} 20`} c={coat} hand={[-60 - legSwing, 26]} skin={skin} />
          <Arm d={`M 68 -116 C 104 -70, 100 -10, ${60 + legSwing} ${mood === 'run' ? -40 : 20}`} c={coat} hand={[60 + legSwing, mood === 'run' ? -34 : 26]} skin={skin} />
        </>
      ) : (
        <>
          <Arm d="M -68 -116 C -104 -70, -100 -10, -84 20" c={coat} hand={[-84, 26]} skin={skin} />
          <Arm d="M 68 -116 C 104 -70, 100 -10, 84 20" c={coat} hand={[84, 26]} skin={skin} />
        </>
      )}
      {/* neck + head */}
      <rect x={-18} y={-166} width={36} height={32} rx={8} fill={skinD} stroke={PAL.ink} strokeWidth={8} />
      <path d="M -48 -236 C -52 -175, -30 -144, 0 -144 C 30 -144, 52 -175, 48 -236 C 44 -270, -44 -270, -48 -236 Z" fill={skin} stroke={PAL.ink} strokeWidth={10} />
      {/* hair on top */}
      {hair !== 'bald' && hatKind === 'none' && (
        <>
          {hair === 'curly' ? (
            [-36, -12, 12, 36].map((x) => <circle key={x} cx={x} cy={-252} r={20} fill={hairC} stroke={PAL.ink} strokeWidth={6} />)
          ) : (
            <path d="M -50 -226 C -56 -282, 56 -282, 50 -226 C 30 -248, -20 -250, -50 -226 Z" fill={hairC} stroke={PAL.ink} strokeWidth={8} />
          )}
          {hair === 'bun' && <circle cx={0} cy={-284} r={24} fill={hairC} stroke={PAL.ink} strokeWidth={7} />}
        </>
      )}
      {/* beard */}
      {facial === 'beard' && <path d="M -46 -196 C -44 -140, -20 -120, 0 -118 C 20 -120, 44 -140, 46 -196 C 30 -170, -30 -170, -46 -196 Z" fill={hairC} stroke={PAL.ink} strokeWidth={7} />}
      {(facial === 'mustache' || facial === 'beard') && <path d="M -26 -180 Q -12 -168, 0 -178 Q 12 -168, 26 -180" fill="none" stroke={hairC} strokeWidth={9} strokeLinecap="round" />}
      {/* face */}
      {shocked ? (
        <>
          <ellipse cx={-19} cy={-206} rx={11} ry={13} fill="#FFFFFF" stroke={PAL.ink} strokeWidth={4} />
          <circle cx={-19} cy={-204} r={4} fill={PAL.ink} />
          <ellipse cx={19} cy={-206} rx={11} ry={13} fill="#FFFFFF" stroke={PAL.ink} strokeWidth={4} />
          <circle cx={19} cy={-204} r={4} fill={PAL.ink} />
          <ellipse cx={0} cy={-160} rx={11} ry={9} fill="#4F1C1C" stroke={PAL.ink} strokeWidth={4} />
        </>
      ) : mood === 'sad' ? (
        <>
          <path d="M -28 -210 Q -19 -202, -10 -206 M 10 -206 Q 19 -202, 28 -210" fill="none" stroke={PAL.ink} strokeWidth={6} strokeLinecap="round" />
          <path d="M -14 -156 Q 0 -166, 14 -156" fill="none" stroke={PAL.ink} strokeWidth={5} strokeLinecap="round" />
          <ellipse cx={-22} cy={-188 + ((f * 1.2) % 30)} rx={5} ry={8} fill={PAL.waterHi} stroke={PAL.ink} strokeWidth={2} />
        </>
      ) : mood === 'angry' ? (
        <>
          <path d="M -32 -222 L -8 -212 M 32 -222 L 8 -212" stroke={PAL.ink} strokeWidth={7} strokeLinecap="round" />
          <circle cx={-18} cy={-202} r={6} fill={PAL.ink} />
          <circle cx={18} cy={-202} r={6} fill={PAL.ink} />
          <path d="M -14 -156 Q 0 -166, 14 -156" fill="none" stroke={PAL.ink} strokeWidth={6} strokeLinecap="round" />
        </>
      ) : mood === 'sleep' ? (
        <>
          <path d="M -28 -206 Q -19 -198, -10 -206 M 10 -206 Q 19 -198, 28 -206" fill="none" stroke={PAL.ink} strokeWidth={6} strokeLinecap="round" />
          <circle cx={0} cy={-160} r={6} fill="#4F1C1C" />
          <text x={60 + ((f * 0.8) % 40)} y={-260 - ((f * 0.8) % 40)} fontSize={40} fontWeight={900} fill={PAL.cream} stroke={PAL.ink} strokeWidth={5} paintOrder="stroke fill" fontFamily="DejaVu Sans, sans-serif">
            Z
          </text>
        </>
      ) : mood === 'think' ? (
        <>
          <circle cx={-14} cy={-210} r={6} fill={PAL.ink} />
          <circle cx={22} cy={-210} r={6} fill={PAL.ink} />
          <path d="M -10 -160 L 14 -162" stroke={PAL.ink} strokeWidth={5} strokeLinecap="round" />
        </>
      ) : blink ? (
        <>
          <line x1={-28} y1={-206} x2={-10} y2={-206} stroke={PAL.ink} strokeWidth={5} />
          <line x1={10} y1={-206} x2={28} y2={-206} stroke={PAL.ink} strokeWidth={5} />
          <path d="M -14 -162 Q 0 -150, 14 -162" fill="none" stroke={PAL.ink} strokeWidth={5} strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={-18} cy={-206} r={6} fill={PAL.ink} />
          <circle cx={18} cy={-206} r={6} fill={PAL.ink} />
          {mood === 'cheer' || mood === 'dance' ? (
            <path d="M -18 -166 Q 0 -140, 18 -166 Z" fill="#4F1C1C" stroke={PAL.ink} strokeWidth={5} strokeLinejoin="round" />
          ) : (
            <path d="M -14 -162 Q 0 -150, 14 -162" fill="none" stroke={PAL.ink} strokeWidth={5} strokeLinecap="round" />
          )}
        </>
      )}
      <ellipse cx={-34} cy={-180} rx={8} ry={5} fill={PAL.crimson} opacity={0.25} />
      <ellipse cx={34} cy={-180} rx={8} ry={5} fill={PAL.crimson} opacity={0.25} />
      <Hat kind={hatKind} c={hatC} />
      {mood === 'stuck' && <path d="M -130 150 C -60 110, 60 110, 130 150 L 130 280 L -130 280 Z" fill={PAL.molasses} stroke={PAL.ink} strokeWidth={8} />}
      {mood === 'think' && (
        <g transform={`translate(110, -330)`} opacity={0.6 + 0.4 * Math.sin(f * 0.15)}>
          <circle cx={-40} cy={60} r={8} fill={PAL.cream} stroke={PAL.ink} strokeWidth={4} />
          <circle cx={-20} cy={34} r={12} fill={PAL.cream} stroke={PAL.ink} strokeWidth={4} />
          <text x={10} y={10} fontSize={64} fontWeight={900} fill={PAL.gold} stroke={PAL.ink} strokeWidth={7} paintOrder="stroke fill" fontFamily="DejaVu Sans, sans-serif">
            ?
          </text>
        </g>
      )}
      </g>
    </svg>
  );
};

/* ───────────────────────── ANIMALS ───────────────────────── */

export const ANIMALS = ['dog', 'cat', 'horse', 'cow', 'pig', 'bird', 'bear', 'elephant', 'sheep', 'monkey', 'camel', 'rat'] as const;

const Eye: React.FC<{x: number; y: number; shock: boolean; r?: number}> = ({x, y, shock, r = 7}) =>
  shock ? (
    <>
      <circle cx={x} cy={y} r={r * 1.8} fill={PAL.white} stroke={PAL.ink} strokeWidth={4} />
      <circle cx={x} cy={y} r={r * 0.6} fill={PAL.ink} />
    </>
  ) : (
    <circle cx={x} cy={y} r={r} fill={PAL.ink} />
  );

const Legs: React.FC<{xs: number[]; top: number; len: number; c: string; f: number; run: boolean; w?: number}> = ({xs, top, len, c, f, run, w = 26}) => (
  <>
    {xs.map((x, i) => {
      const sw = run ? Math.sin(f * 0.5 + (i % 2) * Math.PI) * 22 : Math.sin(f * 0.08 + i) * 2;
      return (
        <g key={i} transform={`rotate(${sw}, ${x}, ${top})`}>
          <rect x={x - w / 2} y={top} width={w} height={len} rx={w / 2.5} fill={c} stroke={PAL.ink} strokeWidth={7} />
        </g>
      );
    })}
  </>
);

/** Side-view animals facing right. Feet at y≈0 in their local box; viewBox bottom = 20. */
export const Animal: React.FC<{frame: number; kind?: string; mood?: string; color?: string; flip?: boolean; seed?: number}> = ({frame, kind = 'dog', mood = 'happy', color, flip = false, seed = 0}) => {
  const f = frame + seed * 13;
  const run = mood === 'run' || mood === 'walk';
  const shock = mood === 'shock' || mood === 'run';
  const bob = run ? Math.abs(Math.sin(f * 0.5)) * -14 : Math.sin(f * 0.1) * 3;
  const k = (ANIMALS as readonly string[]).includes(kind) ? kind : 'dog';
  let el: React.ReactNode = null;

  if (k === 'dog' || k === 'cat' || k === 'rat') {
    const c = col(color, k === 'dog' ? '#B07A4A' : k === 'cat' ? '#E08A3A' : '#8A8590');
    const s = k === 'rat' ? 0.6 : 1;
    el = (
      <g transform={`scale(${s})`}>
        <path d={`M -150 -120 Q ${-220} ${-180 + Math.sin(f * 0.4) * 30} ${k === 'rat' ? -260 : -200} ${k === 'rat' ? -100 : -220}`} fill="none" stroke={PAL.ink} strokeWidth={k === 'rat' ? 12 : 22} strokeLinecap="round" />
        <path d={`M -150 -120 Q ${-220} ${-180 + Math.sin(f * 0.4) * 30} ${k === 'rat' ? -260 : -200} ${k === 'rat' ? -100 : -220}`} fill="none" stroke={k === 'rat' ? PAL.pink : c} strokeWidth={k === 'rat' ? 5 : 12} strokeLinecap="round" />
        <Legs xs={[-120, -80, 60, 100]} top={-90} len={90} c={c} f={f} run={run} />
        <ellipse cx={-10} cy={-120} rx={160} ry={64} fill={c} stroke={PAL.ink} strokeWidth={9} />
        <circle cx={160} cy={-190} r={64} fill={c} stroke={PAL.ink} strokeWidth={9} />
        {k === 'dog' ? (
          <path d="M 120 -240 Q 90 -200 110 -150 Q 140 -190 140 -240 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={7} />
        ) : (
          <>
            <path d="M 116 -236 L 120 -290 L 150 -248 Z" fill={c} stroke={PAL.ink} strokeWidth={7} strokeLinejoin="round" />
            <path d="M 176 -250 L 200 -296 L 210 -238 Z" fill={c} stroke={PAL.ink} strokeWidth={7} strokeLinejoin="round" />
          </>
        )}
        <ellipse cx={218} cy={-178} rx={k === 'dog' ? 30 : 18} ry={k === 'dog' ? 22 : 14} fill={k === 'dog' ? PAL.cream : c} stroke={PAL.ink} strokeWidth={6} />
        <circle cx={240} cy={-186} r={8} fill={k === 'rat' ? PAL.pink : PAL.ink} />
        <Eye x={176} y={-206} shock={shock} />
        {k === 'cat' && <path d="M 222 -170 l 50 -8 M 222 -164 l 50 6" stroke={PAL.ink} strokeWidth={3} />}
      </g>
    );
  } else if (k === 'horse' || k === 'camel' || k === 'cow') {
    const c = col(color, k === 'horse' ? '#7A4A2A' : k === 'camel' ? '#D2A465' : PAL.white);
    el = (
      <g>
        <path d={`M -170 -230 Q -220 ${-160 + Math.sin(f * 0.3) * 20} -200 -110`} fill="none" stroke={PAL.ink} strokeWidth={k === 'horse' ? 26 : 12} strokeLinecap="round" />
        <Legs xs={[-140, -100, 90, 130]} top={-150} len={150} c={c} f={f} run={run} w={30} />
        <ellipse cx={-10} cy={-210} rx={180} ry={k === 'camel' ? 70 : 82} fill={c} stroke={PAL.ink} strokeWidth={9} />
        {k === 'camel' && <path d="M -110 -260 Q -60 -380 0 -260 Q 50 -360 100 -260 Z" fill={c} stroke={PAL.ink} strokeWidth={9} />}
        {k === 'cow' &&
          [
            [-80, -230, 40],
            [40, -190, 34],
            [-20, -250, 22],
          ].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.75} fill={PAL.ink} opacity={0.85} />)}
        <path d={k === 'cow' ? 'M 140 -250 L 190 -330 L 260 -300 L 250 -230 L 170 -200 Z' : 'M 130 -250 L 200 -400 L 240 -390 L 270 -320 L 240 -300 L 190 -220 Z'} fill={c} stroke={PAL.ink} strokeWidth={9} strokeLinejoin="round" />
        {k === 'horse' && <path d="M 140 -260 L 200 -400 L 180 -400 L 120 -270 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />}
        {k === 'cow' && (
          <>
            <path d="M 200 -326 q -10 -40 -30 -46 M 236 -316 q 10 -40 30 -44" fill="none" stroke={PAL.cream} strokeWidth={10} strokeLinecap="round" />
            <ellipse cx={256} cy={-262} rx={26} ry={30} fill={PAL.pink} stroke={PAL.ink} strokeWidth={6} />
          </>
        )}
        <Eye x={k === 'cow' ? 218 : 222} y={k === 'cow' ? -300 : -360} shock={shock} />
      </g>
    );
  } else if (k === 'pig' || k === 'sheep') {
    const c = col(color, k === 'pig' ? PAL.pink : PAL.white);
    el = (
      <g>
        <Legs xs={[-90, -50, 50, 90]} top={-80} len={80} c={k === 'sheep' ? PAL.ink : c} f={f} run={run} w={22} />
        {k === 'sheep' ? (
          [-100, -50, 0, 50, 100, -70, -20, 30, 80].map((x, i) => <circle key={i} cx={x} cy={i < 5 ? -110 : -160} r={50} fill={c} stroke={PAL.ink} strokeWidth={7} />)
        ) : (
          <ellipse cx={0} cy={-130} rx={140} ry={84} fill={c} stroke={PAL.ink} strokeWidth={9} />
        )}
        <circle cx={140} cy={-160} r={58} fill={k === 'sheep' ? '#3B3440' : c} stroke={PAL.ink} strokeWidth={9} />
        {k === 'pig' && (
          <>
            <ellipse cx={196} cy={-150} rx={20} ry={26} fill="#E07090" stroke={PAL.ink} strokeWidth={6} />
            <path d="M 110 -210 L 120 -250 L 150 -214 Z" fill={c} stroke={PAL.ink} strokeWidth={6} />
            <path d="M -140 -150 q -30 -20 -10 -40 q 20 -10 0 -30" fill="none" stroke={PAL.ink} strokeWidth={6} />
          </>
        )}
        <Eye x={150} y={-176} shock={shock} r={k === 'sheep' ? 6 : 7} />
      </g>
    );
  } else if (k === 'bird') {
    const c = col(color, PAL.water);
    const flap = Math.sin(f * 0.6) * 30;
    el = (
      <g transform={`translate(0, -160)`}>
        <ellipse cx={0} cy={0} rx={90} ry={60} fill={c} stroke={PAL.ink} strokeWidth={8} />
        <path d={`M -20 -10 Q -60 ${-90 - flap} -120 ${-60 - flap} Q -80 -10 -20 10 Z`} fill={c} stroke={PAL.ink} strokeWidth={7} />
        <circle cx={80} cy={-40} r={44} fill={c} stroke={PAL.ink} strokeWidth={8} />
        <path d="M 118 -44 L 160 -30 L 118 -20 Z" fill={PAL.gold} stroke={PAL.ink} strokeWidth={5} />
        <Eye x={92} y={-50} shock={shock} r={6} />
        <path d="M -20 58 L -24 150 M 20 58 L 24 150" stroke={PAL.fire} strokeWidth={8} />
      </g>
    );
  } else if (k === 'bear' || k === 'monkey') {
    const c = col(color, k === 'bear' ? '#6B4A33' : '#8A5A3A');
    el = (
      <g>
        <Legs xs={[-120, -80, 80, 120]} top={-110} len={110} c={c} f={f} run={run} w={40} />
        <ellipse cx={0} cy={-170} rx={k === 'bear' ? 170 : 120} ry={k === 'bear' ? 100 : 76} fill={c} stroke={PAL.ink} strokeWidth={9} />
        {k === 'monkey' && <path d="M -120 -170 Q -220 -200 -190 -300 Q -170 -330 -150 -300" fill="none" stroke={PAL.ink} strokeWidth={18} strokeLinecap="round" />}
        <circle cx={160} cy={-230} r={74} fill={c} stroke={PAL.ink} strokeWidth={9} />
        <circle cx={120} cy={-300} r={24} fill={c} stroke={PAL.ink} strokeWidth={7} />
        <circle cx={196} cy={-300} r={24} fill={c} stroke={PAL.ink} strokeWidth={7} />
        <ellipse cx={200} cy={-208} rx={34} ry={26} fill={k === 'monkey' ? '#E8C39A' : '#A57A55'} stroke={PAL.ink} strokeWidth={6} />
        <circle cx={226} cy={-216} r={9} fill={PAL.ink} />
        <Eye x={176} y={-252} shock={shock} />
      </g>
    );
  } else if (k === 'elephant') {
    const c = col(color, '#9AA0A8');
    el = (
      <g>
        <Legs xs={[-140, -80, 80, 140]} top={-160} len={160} c={c} f={f} run={run} w={52} />
        <ellipse cx={-10} cy={-250} rx={210} ry={130} fill={c} stroke={PAL.ink} strokeWidth={10} />
        <circle cx={180} cy={-300} r={100} fill={c} stroke={PAL.ink} strokeWidth={10} />
        <path d={`M 250 -260 Q 300 -160 ${270 + Math.sin(f * 0.15) * 20} -80`} fill="none" stroke={PAL.ink} strokeWidth={50} strokeLinecap="round" />
        <path d={`M 250 -260 Q 300 -160 ${270 + Math.sin(f * 0.15) * 20} -80`} fill="none" stroke={c} strokeWidth={34} strokeLinecap="round" />
        <path d="M 110 -380 Q 30 -350 50 -240 Q 110 -230 140 -280 Z" fill="#848A92" stroke={PAL.ink} strokeWidth={8} />
        <path d="M 230 -230 q 20 30 50 30" fill="none" stroke={PAL.cream} strokeWidth={14} strokeLinecap="round" />
        <Eye x={210} y={-330} shock={shock} />
      </g>
    );
  }

  return (
    <svg width={640} height={520} viewBox="-320 -500 640 520" style={{transform: `translateY(${bob}px) scaleX(${flip ? -1 : 1})`, overflow: 'visible'}}>
      <ellipse cx={0} cy={4} rx={200} ry={16} fill="rgba(20,18,24,0.28)" />
      {el}
    </svg>
  );
};
