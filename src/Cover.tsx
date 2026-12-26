import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {Backdrop} from './lib/backdrops';
import {FONT, PAL, col, ink, vlen} from './lib/pal';
import {Stage} from './lib/Stage';
import {EPISODE, IMAGES} from './generated/episode';

export const Cover: React.FC = () => {
  const c = EPISODE.cover;
  const frame = 40;
  const pillBg = col(c.pillColor, PAL.rust);
  const hook = IMAGES[EPISODE.shots[0]?.id ?? ''];
  let y = 330;
  return (
    <AbsoluteFill style={{backgroundColor: '#142334', overflow: 'hidden'}}>
      {hook ? (
        <>
          {/* the hook shot's archival picture, full-bleed and darkened so the title stays readable */}
          <Img src={staticFile(hook.src)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.06)'}} />
          <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(15,12,10,0.78) 0%, rgba(15,12,10,0.35) 40%, rgba(15,12,10,0.2) 65%, rgba(15,12,10,0.8) 100%)'}} />
        </>
      ) : (
        <>
          <Backdrop kind={c.backdrop.kind} mode={c.backdrop.mode} frame={frame} bgX={0} />
          <Stage actors={c.actors} props={c.props} effects={c.effects} c={{frame, age: 200, dur: 400, p: 0.5, clauseStarts: [0], fps: 30}} />
        </>
      )}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        <rect x={270} y={120} width={540} height={72} rx={14} fill={PAL.gold} stroke={PAL.ink} strokeWidth={10} />
        <text x={540} y={169} textAnchor="middle" fontFamily={FONT} fontSize={34} fontWeight={900} letterSpacing={2} fill={PAL.ink}>
          BOOK INK · WISDOM
        </text>
        {c.lines.slice(0, 3).map((l, i) => {
          const s = Math.min(i === 1 ? 96 : 84, Math.floor(1700 / Math.max(8, vlen(l.t))));
          const yy = y;
          y += s + 26;
          return (
            <text key={i} x={540} y={yy} textAnchor="middle" fontFamily={FONT} fontSize={s} fontWeight={900} fill={col(l.color, i === 1 ? PAL.gold : PAL.cream)} stroke={PAL.ink} strokeWidth={s * 0.22} paintOrder="stroke fill">
              {l.t}
            </text>
          );
        })}
        <rect x={110} y={1605} width={860} height={92} rx={16} fill={pillBg} stroke={PAL.ink} strokeWidth={11} />
        <text x={540} y={1664} textAnchor="middle" fontFamily={FONT} fontSize={vlen(c.pill) > 34 ? Math.floor(32 * 34 / vlen(c.pill)) : 32} fontWeight={900} fill={ink(pillBg)}>
          {c.pill}
        </text>
      </svg>
    </AbsoluteFill>
  );
};
