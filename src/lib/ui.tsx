import React from 'react';
import {spring, useVideoConfig} from 'remotion';
import {FONT, PAL, clamp, col, ink, vlen} from './pal';

export type SubSpan = {text: string; from: number; to: number};

export const SubtitleBar: React.FC<{frame: number; subs: SubSpan[]}> = ({frame, subs}) => {
  const active = subs.find((s) => frame >= s.from && frame < s.to);
  if (!active) return null;
  const pop = clamp((frame - active.from) / 4, 0, 1);
  const words = active.text.split(' ').filter(Boolean);
  const prog = clamp((frame - active.from) / Math.max(1, active.to - active.from), 0, 0.999);
  const activeWordIdx = Math.floor(prog * words.length);

  const lines: {word: string; idx: number}[][] = [];
  let cur: {word: string; idx: number}[] = [];
  let curText = '';
  words.forEach((w, i) => {
    if (curText && vlen(curText + ' ' + w) > 22) {
      lines.push(cur);
      cur = [{word: w, idx: i}];
      curText = w;
    } else {
      cur.push({word: w, idx: i});
      curText = curText ? curText + ' ' + w : w;
    }
  });
  if (cur.length) lines.push(cur);

  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 138, display: 'flex', justifyContent: 'center', pointerEvents: 'none', transform: `scale(${0.92 + pop * 0.08})`}}>
      <svg width={980} height={200} viewBox="0 0 980 200" style={{overflow: 'visible'}}>
        {lines.map((ln, lIdx) => (
          <text key={lIdx} x={490} y={82 + lIdx * 68} textAnchor="middle" fontFamily={FONT} fontSize={52} fontWeight={900} stroke={PAL.ink} strokeWidth={16} strokeLinejoin="round" paintOrder="stroke fill">
            {ln.map((item, wIdx) => {
              const isCurrent = item.idx === activeWordIdx;
              const isPast = item.idx < activeWordIdx;
              const fill = isCurrent ? PAL.flame : isPast ? PAL.gold : PAL.cream;
              return (
                <tspan key={item.idx} fill={fill} fontSize={isCurrent ? 56 : 52}>
                  {wIdx > 0 ? ' ' : ''}
                  {item.word}
                </tspan>
              );
            })}
          </text>
        ))}
      </svg>
    </div>
  );
};

const fitSize = (text: string, base: number, maxChars: number) => (vlen(text) > maxChars ? Math.max(base * 0.62, (base * maxChars) / vlen(text)) : base);

export const BannerPill: React.FC<{text: string; color?: string; age: number; y?: number; rot?: number}> = ({text, color, age, y = 200, rot = -1.5}) => {
  const {fps} = useVideoConfig();
  const bg = col(color, PAL.gold);
  const sc = spring({frame: Math.max(0, age), fps, config: {damping: 11, stiffness: 185}});
  return (
    <div style={{position: 'absolute', top: y, left: '50%', transform: `translateX(-50%) rotate(${rot}deg) scale(${sc})`, pointerEvents: 'none'}}>
      <svg width={940} height={118} viewBox="0 0 940 118" style={{overflow: 'visible'}}>
        <rect x={24} y={18} width={908} height={86} rx={16} fill={PAL.ink} />
        <rect x={16} y={10} width={908} height={86} rx={16} fill={bg} stroke={PAL.ink} strokeWidth={10} />
        <text x={470} y={66} textAnchor="middle" fontFamily={FONT} fontSize={fitSize(text, 31, 44)} fontWeight={900} fill={ink(bg)}>
          {text}
        </text>
      </svg>
    </div>
  );
};

export const StatCard: React.FC<{age: number; l1: string; l2?: string; color?: string; top?: number; rot?: number}> = ({age, l1, l2, color, top = 360, rot = 1.5}) => {
  const {fps} = useVideoConfig();
  const bg = col(color, PAL.cream);
  const fg = ink(bg);
  const accent = fg === PAL.ink ? PAL.crimson : PAL.gold;
  const sc = spring({frame: Math.max(0, age - 4), fps, config: {damping: 11, stiffness: 175}});
  return (
    <div style={{position: 'absolute', top, left: '50%', transform: `translateX(-50%) rotate(${rot}deg) scale(${sc})`, pointerEvents: 'none'}}>
      <svg width={880} height={180} viewBox="0 0 880 180" style={{overflow: 'visible'}}>
        <rect x={26} y={22} width={848} height={146} rx={20} fill={PAL.ink} />
        <rect x={16} y={12} width={848} height={146} rx={20} fill={bg} stroke={PAL.ink} strokeWidth={11} />
        <rect x={36} y={26} width={12} height={118} rx={6} fill={accent} />
        <text x={446} y={l2 ? 78 : 102} textAnchor="middle" fontFamily={FONT} fontSize={fitSize(l1, 46, 28)} fontWeight={900} fill={accent}>
          {l1}
        </text>
        {l2 && (
          <text x={446} y={130} textAnchor="middle" fontFamily={FONT} fontSize={fitSize(l2, 30, 44)} fontWeight={800} fill={fg}>
            {l2}
          </text>
        )}
      </svg>
    </div>
  );
};

export const ProgressBar: React.FC<{frame: number; total: number}> = ({frame, total}) => {
  const pct = clamp((frame / Math.max(1, total - 1)) * 100, 0, 100);
  return (
    <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 10, backgroundColor: 'rgba(20, 18, 24, 0.55)', pointerEvents: 'none'}}>
      <div style={{width: `${pct}%`, height: '100%', backgroundColor: PAL.gold, boxShadow: '0 0 10px rgba(244, 197, 67, 0.7)'}} />
    </div>
  );
};

export const Watermark: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      top: 56,
      left: 44,
      padding: '10px 22px',
      backgroundColor: PAL.gold,
      border: `6px solid ${PAL.ink}`,
      borderRadius: 12,
      fontFamily: FONT,
      fontSize: 28,
      fontWeight: 900,
      letterSpacing: 2,
      color: PAL.ink,
      boxShadow: '4px 4px 0px #141218',
    }}
  >
    BOOK INK · WISDOM
  </div>
);
