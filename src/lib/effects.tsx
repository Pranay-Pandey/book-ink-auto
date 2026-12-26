import React from 'react';
import {Anim, PAL, av, clamp01, col} from './pal';
import {Flames} from './props';

export const EFFECT_KINDS = ['flood', 'fire', 'explosion', 'rain', 'snow', 'smoke', 'lightning', 'sparkles', 'confetti', 'speedlines', 'questions', 'swarm', 'spotlight'] as const;

export type EffectSpec = {
  kind: string;
  color?: string;
  height?: Anim; // flood / fire height in px
  lead?: Anim; // flood crest x
  level?: boolean; // flood: flat rising level instead of a wave
  at?: number; // explosion / flash: fraction of the shot when it fires (0..1)
  x?: number;
  y?: number;
  intensity?: number; // 0..1
};

const W = 1080;
const H = 1920;
const Full: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible'}}>
    {children}
  </svg>
);

const shade = (hex: string, amt: number) => {
  const h = hex.replace('#', '');
  const n = (i: number) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * (1 + amt))));
  return `#${[n(0), n(2), n(4)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

const Flood: React.FC<{frame: number; p: number; e: EffectSpec}> = ({frame, p, e}) => {
  const c = col(e.color, PAL.water);
  const hi = shade(c, 0.6);
  const mid = shade(c, 0.25);
  const height = av(e.height, p, 600);
  const base = 1940;
  const top = base - height;
  const w = Math.sin(frame * 0.3) * 14;
  if (e.level) {
    return (
      <Full>
        <path d={`M -40 ${top} ${Array.from({length: 12}, (_, i) => `Q ${i * 100 + 50} ${top + (i % 2 ? 18 : -18) + w} ${(i + 1) * 100} ${top}`).join(' ')} L 1120 ${H + 40} L -40 ${H + 40} Z`} fill={c} stroke={PAL.ink} strokeWidth={10} opacity={0.92} />
        <path d={`M 60 ${top + 60} q 80 -20 160 0 M 520 ${top + 110} q 80 -20 160 0 M 820 ${top + 50} q 60 -16 120 0`} fill="none" stroke={hi} strokeWidth={10} strokeLinecap="round" opacity={0.7} />
      </Full>
    );
  }
  const L = av(e.lead, p, 540);
  const c0 = top;
  const d =
    `M -220 ${base} L -220 ${c0 + 140} ` +
    `C ${L - 520} ${c0 + 60 + w}, ${L - 320} ${c0 - 10 - w}, ${L - 160} ${c0} ` +
    `C ${L - 50} ${c0 + 6}, ${L + 30} ${c0 + 70}, ${L} ${c0 + 150} ` +
    `C ${L - 40} ${c0 + 120}, ${L - 95} ${c0 + 150}, ${L - 75} ${c0 + 225} ` +
    `C ${L - 45} ${c0 + 340}, ${L + 40} ${base - 260}, ${L + 90} ${base} Z`;
  return (
    <Full>
      <path d={d} fill={c} stroke={PAL.ink} strokeWidth={12} strokeLinejoin="round" />
      <path d={`M -220 ${c0 + 210} C ${L - 520} ${c0 + 130 + w}, ${L - 330} ${c0 + 60}, ${L - 170} ${c0 + 70}`} fill="none" stroke={hi} strokeWidth={18} strokeLinecap="round" opacity={0.75} />
      <path d={`M ${L - 300} ${c0 + 380} C ${L - 220} ${c0 + 330}, ${L - 160} ${c0 + 360}, ${L - 110} ${c0 + 420}`} fill="none" stroke={mid} strokeWidth={14} strokeLinecap="round" />
      {Array.from({length: 6}, (_, k) => {
        const t = ((frame * 1.6 + k * 26) % 100) / 100;
        return <circle key={k} cx={L - 60 + t * 160} cy={c0 + 40 - Math.sin(t * Math.PI) * 130 + k * 12} r={16 - k} fill={mid} stroke={PAL.ink} strokeWidth={4} opacity={1 - t} />;
      })}
    </Full>
  );
};

export const Effect: React.FC<{frame: number; age: number; dur: number; p: number; e: EffectSpec}> = ({frame, age, dur, p, e}) => {
  const k = e.kind;
  const I = clamp01(e.intensity ?? 0.7);
  switch (k) {
    case 'flood':
      return <Flood frame={frame} p={p} e={e} />;
    case 'fire': {
      const h = av(e.height, p, 1.2);
      return (
        <Full>
          <rect x={0} y={0} width={W} height={H} fill={PAL.fire} opacity={0.08 + 0.04 * Math.sin(frame * 0.4)} />
          {[-40, 200, 440, 680, 920, 1160].map((x, i) => (
            <Flames key={i} x={x} y={1930} s={h * (0.9 + (i % 2) * 0.3)} frame={frame + i * 7} />
          ))}
        </Full>
      );
    }
    case 'explosion': {
      const atF = Math.round((e.at ?? 0.3) * dur);
      const t = age - atF;
      if (t < 0 || t > 40) return null;
      const r = 60 + t * 24;
      const x = e.x ?? 540;
      const y = e.y ?? 950;
      return (
        <>
          {t < 6 && <div style={{position: 'absolute', inset: 0, backgroundColor: PAL.cream, opacity: 0.6 * (1 - t / 6)}} />}
          <Full>
            <g transform={`translate(${x}, ${y})`} opacity={1 - t / 40}>
              {Array.from({length: 12}, (_, i) => (
                <path key={i} d={`M 0 ${-r * 0.4} L 30 ${-r} L -30 ${-r} Z`} fill={i % 2 ? PAL.fire : PAL.flame} stroke={PAL.ink} strokeWidth={6} transform={`rotate(${i * 30 + t * 2})`} />
              ))}
              <circle r={r * 0.45} fill={PAL.flame} stroke={PAL.ink} strokeWidth={8} />
              <circle r={r * 0.22} fill={PAL.white} />
            </g>
          </Full>
        </>
      );
    }
    case 'rain':
      return (
        <Full>
          <rect width={W} height={H} fill="#1C2A3A" opacity={0.18} />
          {Array.from({length: Math.round(60 * I + 20)}, (_, i) => {
            const x = (i * 157) % W;
            const y = ((i * 263 + frame * 42) % (H + 200)) - 100;
            return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 70} stroke={PAL.waterHi} strokeWidth={4} opacity={0.6} />;
          })}
        </Full>
      );
    case 'snow':
      return (
        <Full>
          {Array.from({length: Math.round(70 * I + 20)}, (_, i) => {
            const x = ((i * 157 + Math.sin(frame * 0.05 + i) * 40) % W + W) % W;
            const y = ((i * 263 + frame * 5) % (H + 100)) - 50;
            return <circle key={i} cx={x} cy={y} r={4 + (i % 4) * 2} fill={PAL.white} opacity={0.85} />;
          })}
        </Full>
      );
    case 'smoke':
      return (
        <Full>
          {Array.from({length: 9}, (_, i) => {
            const t = ((frame * 0.8 + i * 40) % 360) / 360;
            return <circle key={i} cx={(i * 140) % W + Math.sin(t * 6 + i) * 60} cy={1500 - t * 1300} r={90 + t * 160} fill="#4A4A50" opacity={(0.45 * I) * Math.sin(t * Math.PI)} />;
          })}
        </Full>
      );
    case 'lightning': {
      const cyc = (frame + 13) % 75;
      if (cyc > 8) return null;
      const x = e.x ?? 300 + ((Math.floor(frame / 75) * 337) % 500);
      return (
        <>
          <div style={{position: 'absolute', inset: 0, backgroundColor: PAL.white, opacity: cyc < 3 ? 0.45 : 0.15}} />
          <Full>
            <path d={`M ${x} 120 L ${x - 60} 520 L ${x + 30} 520 L ${x - 50} 980 L ${x + 120} 440 L ${x + 20} 440 L ${x + 90} 120 Z`} fill={PAL.flame} stroke={PAL.ink} strokeWidth={8} strokeLinejoin="round" />
          </Full>
        </>
      );
    }
    case 'sparkles':
      return (
        <Full>
          {Array.from({length: 14}, (_, i) => {
            const t = ((frame * 1.2 + i * 23) % 60) / 60;
            const x = (e.x ?? 540) + Math.cos(i * 2.4) * (120 + (i % 4) * 70);
            const y = (e.y ?? 900) + Math.sin(i * 2.4) * (120 + (i % 3) * 80);
            const s = Math.sin(t * Math.PI) * 26;
            return <path key={i} d={`M ${x} ${y - s} L ${x + s * 0.3} ${y - s * 0.3} L ${x + s} ${y} L ${x + s * 0.3} ${y + s * 0.3} L ${x} ${y + s} L ${x - s * 0.3} ${y + s * 0.3} L ${x - s} ${y} L ${x - s * 0.3} ${y - s * 0.3} Z`} fill={col(e.color, PAL.flame)} stroke={PAL.ink} strokeWidth={3} />;
          })}
        </Full>
      );
    case 'confetti':
      return (
        <Full>
          {Array.from({length: 50}, (_, i) => {
            const x = ((i * 97 + Math.sin(frame * 0.08 + i) * 50) % W + W) % W;
            const y = ((i * 211 + frame * (6 + (i % 4))) % (H + 100)) - 50;
            return <rect key={i} x={x} y={y} width={18} height={30} fill={[PAL.crimson, PAL.gold, PAL.water, PAL.leaf, PAL.pink][i % 5]} stroke={PAL.ink} strokeWidth={3} transform={`rotate(${frame * 6 + i * 40}, ${x + 9}, ${y + 15})`} />;
          })}
        </Full>
      );
    case 'speedlines':
      return (
        <Full>
          {Array.from({length: 18}, (_, i) => {
            const y = 300 + ((i * 89) % 1400);
            const x = ((frame * 60 + i * 300) % 1600) - 300;
            return <line key={i} x1={x} y1={y} x2={x + 200 + (i % 3) * 80} y2={y} stroke={PAL.cream} strokeWidth={6} strokeLinecap="round" opacity={0.6} />;
          })}
        </Full>
      );
    case 'questions':
      return (
        <Full>
          {Array.from({length: 6}, (_, i) => {
            const t = ((frame * 0.9 + i * 30) % 120) / 120;
            const x = 140 + ((i * 173) % 800);
            return (
              <text key={i} x={x} y={1100 - t * 500} fontSize={90} fontWeight={900} fill={PAL.gold} stroke={PAL.ink} strokeWidth={9} paintOrder="stroke fill" opacity={Math.sin(t * Math.PI)} fontFamily="DejaVu Sans, sans-serif">
                ?
              </text>
            );
          })}
        </Full>
      );
    case 'swarm': {
      const c = col(e.color, '#2A2830');
      return (
        <Full>
          {Array.from({length: Math.round(80 * I + 20)}, (_, i) => {
            const a = frame * 0.05 + i * 0.7;
            const x = (e.x ?? 540) + Math.cos(a * 1.3 + i) * (150 + (i % 7) * 50) + Math.sin(frame * 0.11 + i) * 30;
            const y = (e.y ?? 800) + Math.sin(a + i * 0.3) * (120 + (i % 5) * 40);
            return (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <ellipse rx={10} ry={6} fill={c} />
                <ellipse cx={-2} cy={-8} rx={7} ry={4 * Math.abs(Math.sin(frame * 1.2 + i))} fill={PAL.white} opacity={0.6} />
              </g>
            );
          })}
        </Full>
      );
    }
    case 'spotlight':
      return (
        <Full>
          <defs>
            <radialGradient id="spot" cx={(e.x ?? 540) / W} cy={(e.y ?? 1100) / H} r="0.45">
              <stop offset="0%" stopColor="#000" stopOpacity={0} />
              <stop offset="60%" stopColor="#000" stopOpacity={0} />
              <stop offset="100%" stopColor="#000" stopOpacity={0.7} />
            </radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#spot)" />
        </Full>
      );
    default:
      return null;
  }
};
