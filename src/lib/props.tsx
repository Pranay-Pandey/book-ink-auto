import React from 'react';
import {FONT, PAL, clamp01, col} from './pal';

export type PropArgs = {frame: number; color?: string; color2?: string; label?: string; state?: string; p: number; seed?: number};

const S = 9; // standard stroke

const Label: React.FC<{x: number; y: number; t?: string; size?: number; fill?: string}> = ({x, y, t, size = 40, fill = PAL.cream}) =>
  t ? (
    <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontSize={size} fontWeight={900} fill={fill} stroke={PAL.ink} strokeWidth={size * 0.2} paintOrder="stroke fill">
      {t.length > 18 ? t.slice(0, 18) : t}
    </text>
  ) : null;

/* Each prop draws with its ground contact at y=0, centred on x=0. `box` = [width, height] used for the wrapper. */
type Def = {box: [number, number]; draw: (a: PropArgs) => React.ReactNode};

const ship: Def = {
  box: [760, 620],
  draw: ({frame, color, label, state, p}) => {
    const sinking = state === 'sinking';
    const tilt = sinking ? p * 22 : Math.sin(frame * 0.06) * 2;
    const drop = sinking ? p * 220 : Math.sin(frame * 0.08) * 6;
    const hull = col(color, '#3B3440');
    const variant = state === 'steam' || state === 'warship' ? state : 'sail';
    return (
      <g transform={`translate(0, ${drop}) rotate(${tilt})`}>
        <path d="M -340 -150 L 340 -150 L 270 -10 L -270 -10 Z" fill={hull} stroke={PAL.ink} strokeWidth={S + 2} strokeLinejoin="round" />
        <rect x={-340} y={-150} width={680} height={22} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={6} />
        {[-220, -120, -20, 80, 180].map((x) => (
          <circle key={x} cx={x} cy={-80} r={14} fill={PAL.cream} stroke={PAL.ink} strokeWidth={5} />
        ))}
        {variant === 'sail' ? (
          <>
            <rect x={-12} y={-560} width={24} height={410} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
            <path d={`M 12 -540 Q ${180 + Math.sin(frame * 0.1) * 14} -400 12 -260 Z`} fill={PAL.cream} stroke={PAL.ink} strokeWidth={8} />
            <path d={`M -12 -500 Q ${-170 - Math.sin(frame * 0.1) * 12} -380 -12 -250 Z`} fill={PAL.cream} stroke={PAL.ink} strokeWidth={8} />
            <path d="M 12 -560 L 90 -540 L 12 -520 Z" fill={PAL.crimson} stroke={PAL.ink} strokeWidth={5} />
          </>
        ) : (
          <>
            <rect x={-200} y={-240} width={360} height={90} fill={PAL.cream} stroke={PAL.ink} strokeWidth={8} />
            {[-120, 40].map((x, i) => (
              <g key={x}>
                <rect x={x} y={-370} width={70} height={130} fill={i ? PAL.crimson : PAL.gold} stroke={PAL.ink} strokeWidth={8} />
                <circle cx={x + 35 + ((frame * 0.8 + i * 30) % 80) * 0.6} cy={-400 - ((frame * 0.8 + i * 30) % 80)} r={26 + ((frame * 0.8 + i * 30) % 80) * 0.2} fill="#D8D4CC" opacity={0.7 - ((frame * 0.8 + i * 30) % 80) / 120} />
              </g>
            ))}
            {variant === 'warship' && (
              <>
                <rect x={180} y={-200} width={160} height={22} fill={PAL.steelDark} stroke={PAL.ink} strokeWidth={6} />
                <rect x={-320} y={-200} width={130} height={22} fill={PAL.steelDark} stroke={PAL.ink} strokeWidth={6} />
              </>
            )}
          </>
        )}
        <Label x={0} y={-30} t={label} size={34} />
        {state === 'fire' && <Flames x={-60} y={-160} s={1.1} frame={frame} />}
      </g>
    );
  },
};

const Flames: React.FC<{x: number; y: number; s: number; frame: number}> = ({x, y, s, frame}) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    {[-60, 0, 60].map((dx, i) => {
      const h = 120 + Math.sin(frame * 0.5 + i * 2) * 30;
      return (
        <g key={i}>
          <path d={`M ${dx - 46} 0 Q ${dx - 50} ${-h * 0.6} ${dx} ${-h} Q ${dx + 50} ${-h * 0.6} ${dx + 46} 0 Z`} fill={PAL.fire} stroke={PAL.ink} strokeWidth={6} />
          <path d={`M ${dx - 22} 0 Q ${dx - 24} ${-h * 0.4} ${dx} ${-h * 0.62} Q ${dx + 24} ${-h * 0.4} ${dx + 22} 0 Z`} fill={PAL.flame} />
        </g>
      );
    })}
  </g>
);

const house: Def = {
  box: [460, 520],
  draw: ({color, label, state, frame}) => {
    const c = col(color, '#D8C29A');
    const ruined = state === 'ruined';
    return (
      <g>
        <rect x={-200} y={-300} width={400} height={300} fill={c} stroke={PAL.ink} strokeWidth={S} />
        {ruined ? (
          <path d="M -220 -296 L -100 -420 L 20 -330 L 60 -380 L 220 -296 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
        ) : (
          <path d="M -230 -290 L 0 -470 L 230 -290 Z" fill={col(state === 'red' ? 'crimson' : undefined, PAL.brick)} stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
        )}
        <rect x={-40} y={-150} width={80} height={150} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={7} />
        {[-140, 80].map((x) => (
          <rect key={x} x={x} y={-240} width={60} height={70} fill={PAL.gold} stroke={PAL.ink} strokeWidth={7} opacity={0.85} />
        ))}
        <Label x={0} y={-330} t={label} size={36} />
        {state === 'fire' && <Flames x={0} y={-300} s={1.2} frame={frame} />}
      </g>
    );
  },
};

const castle: Def = {
  box: [700, 700],
  draw: ({color, label, state, frame}) => {
    const c = col(color, '#B8B0A0');
    const tower = (x: number, h: number) => (
      <g key={x}>
        <rect x={x - 70} y={-h} width={140} height={h} fill={c} stroke={PAL.ink} strokeWidth={S} />
        {[-60, -20, 20].map((dx) => (
          <rect key={dx} x={x + dx} y={-h - 40} width={40} height={40} fill={c} stroke={PAL.ink} strokeWidth={7} />
        ))}
        <path d={`M ${x - 80} ${-h - 40} L ${x} ${-h - 160} L ${x + 80} ${-h - 40} Z`} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={7} />
        <rect x={x - 16} y={-h + 60} width={32} height={60} rx={16} fill={PAL.ink} />
      </g>
    );
    return (
      <g>
        <rect x={-260} y={-320} width={520} height={320} fill={c} stroke={PAL.ink} strokeWidth={S} />
        {[-220, -140, -60, 20, 100, 180].map((x) => (
          <rect key={x} x={x} y={-360} width={50} height={44} fill={c} stroke={PAL.ink} strokeWidth={7} />
        ))}
        {tower(-280, 460)}
        {tower(280, 460)}
        <path d="M -70 0 L -70 -130 Q 0 -200 70 -130 L 70 0 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={S} />
        <path d={`M 280 -620 L 280 -720 L ${370 + Math.sin(frame * 0.2) * 8} -700 L 280 -680`} fill={PAL.gold} stroke={PAL.ink} strokeWidth={6} />
        <Label x={0} y={-240} t={label} size={38} />
        {state === 'fire' && <Flames x={-280} y={-500} s={1} frame={frame} />}
      </g>
    );
  },
};

const tower: Def = {
  box: [300, 900],
  draw: ({color, label, state, frame, p}) => {
    const c = col(color, '#C9B48A');
    const lean = state === 'leaning' ? 8 : state === 'falling' ? p * 70 : 0;
    return (
      <g transform={`rotate(${lean}, 0, 0)`}>
        <rect x={-110} y={-820} width={220} height={820} fill={c} stroke={PAL.ink} strokeWidth={S} />
        {Array.from({length: 7}, (_, r) => (
          <g key={r}>
            <rect x={-110} y={-820 + r * 117} width={220} height={14} fill={PAL.ink} opacity={0.2} />
            <rect x={-30} y={-780 + r * 117} width={60} height={70} rx={30} fill={PAL.ink} opacity={0.75} />
          </g>
        ))}
        <path d="M -130 -820 L 0 -900 L 130 -820 Z" fill={PAL.crimson} stroke={PAL.ink} strokeWidth={S} />
        <Label x={0} y={-860} t={label} size={34} />
        {state === 'fire' && <Flames x={0} y={-820} s={1} frame={frame} />}
      </g>
    );
  },
};

const tank: Def = {
  box: [620, 760],
  draw: ({frame, color, label, state, p}) => {
    const liquid = col(color, PAL.molasses);
    const burst = state === 'burst' ? clamp01(p * 1.4) : 0;
    const shake = burst > 0 && burst < 0.35 ? Math.sin(frame * 2.3) * 6 : 0;
    const open = clamp01((burst - 0.25) / 0.75);
    return (
      <g transform={`translate(${shake}, -280)`}>
        {open < 0.05 ? (
          <>
            <path d="M -240 -330 L -240 270 Q 0 310, 240 270 L 240 -330 Z" fill={PAL.steel} stroke={PAL.ink} strokeWidth={11} />
            <path d="M -240 -330 Q 0 -400, 240 -330 Q 0 -290, -240 -330 Z" fill={PAL.steelDark} stroke={PAL.ink} strokeWidth={10} />
            {[-180, -40, 100].map((y) => (
              <path key={y} d={`M -240 ${y} Q 0 ${y + 40}, 240 ${y}`} fill="none" stroke={PAL.ink} strokeWidth={5} opacity={0.55} />
            ))}
            <Label x={0} y={-60} t={label} size={44} />
            {state === 'leaking' &&
              [-150, 30, 170].map((x, k) => {
                const t = ((frame * 2 + k * 23) % 60) / 60;
                return (
                  <g key={k}>
                    <path d={`M ${x} ${-10 + k * 70} L ${x} ${60 + k * 60}`} stroke={liquid} strokeWidth={10} strokeLinecap="round" />
                    <ellipse cx={x} cy={70 + k * 60 + t * 140} rx={9} ry={13} fill={liquid} opacity={1 - t} />
                  </g>
                );
              })}
          </>
        ) : (
          <>
            <path d={`M -240 270 L ${-240 - open * 120} ${-200 - open * 40} L ${-120 - open * 80} ${-260 - open * 20} L -60 270 Z`} fill={PAL.steel} stroke={PAL.ink} strokeWidth={10} />
            <path d={`M 240 270 L ${240 + open * 130} ${-180 - open * 50} L ${120 + open * 90} ${-280 - open * 10} L 60 270 Z`} fill={PAL.steel} stroke={PAL.ink} strokeWidth={10} />
            <path d={`M -260 280 C -200 ${120 - open * 160}, -60 ${-60 - open * 260}, 0 ${-120 - open * 260} C 60 ${-60 - open * 260}, 200 ${120 - open * 160}, 260 280 Z`} fill={liquid} stroke={PAL.ink} strokeWidth={10} />
            {Array.from({length: 6}, (_, k) => (
              <circle key={k} cx={(k - 2.5) * 110 * (0.6 + open)} cy={-200 - open * 260 + Math.abs(k - 2.5) * 50} r={18 + (k % 3) * 8} fill={liquid} stroke={PAL.ink} strokeWidth={5} />
            ))}
          </>
        )}
      </g>
    );
  },
};

const barrel: Def = {
  box: [240, 320],
  draw: ({color, label}) => (
    <g>
      <path d="M -90 -280 Q -120 -140 -90 0 L 90 0 Q 120 -140 90 -280 Z" fill={col(color, PAL.wood)} stroke={PAL.ink} strokeWidth={S} />
      {[-240, -40].map((y) => (
        <path key={y} d={`M -100 ${y} L 100 ${y}`} stroke={PAL.steelDark} strokeWidth={14} />
      ))}
      <Label x={0} y={-125} t={label} size={30} />
    </g>
  ),
};

const car: Def = {
  box: [560, 320],
  draw: ({frame, color, state}) => {
    const c = col(color, PAL.crimson);
    const roll = state === 'moving' ? frame * 8 : 0;
    return (
      <g>
        <path d="M -250 -60 L -250 -140 L -120 -150 L -70 -250 L 110 -250 L 160 -150 L 250 -140 L 250 -60 Z" fill={c} stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
        <path d="M -50 -230 L 90 -230 L 130 -155 L -90 -155 Z" fill={PAL.waterHi} stroke={PAL.ink} strokeWidth={6} />
        <line x1={20} y1={-230} x2={20} y2={-155} stroke={PAL.ink} strokeWidth={6} />
        <circle cx={246} cy={-110} r={16} fill={PAL.gold} stroke={PAL.ink} strokeWidth={5} />
        {[-150, 150].map((x) => (
          <g key={x} transform={`translate(${x}, -56) rotate(${roll})`}>
            <circle r={56} fill="#2A2830" stroke={PAL.ink} strokeWidth={8} />
            <circle r={22} fill={PAL.steel} />
            <line x1={-22} y1={0} x2={22} y2={0} stroke={PAL.ink} strokeWidth={5} />
          </g>
        ))}
      </g>
    );
  },
};

const train: Def = {
  box: [820, 520],
  draw: ({frame, color, state}) => {
    const c = col(color, '#2A2830');
    const roll = state === 'moving' ? frame * 8 : 0;
    const puff = (frame * 1.4) % 90;
    return (
      <g>
        <rect x={-380} y={-150} width={480} height={100} rx={40} fill={c} stroke={PAL.ink} strokeWidth={S} />
        <rect x={100} y={-330} width={260} height={280} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={S} />
        <rect x={150} y={-290} width={150} height={90} fill={PAL.gold} stroke={PAL.ink} strokeWidth={7} />
        <rect x={80} y={-350} width={300} height={30} fill={c} stroke={PAL.ink} strokeWidth={7} />
        <path d="M -310 -150 L -330 -300 L -230 -300 L -250 -150 Z" fill={c} stroke={PAL.ink} strokeWidth={S} />
        <circle cx={-280 - puff * 0.8} cy={-330 - puff * 1.6} r={30 + puff * 0.5} fill="#E9E5DC" opacity={1 - puff / 90} />
        <path d="M -380 -60 L -440 -10 L -380 -10 Z" fill={PAL.steelDark} stroke={PAL.ink} strokeWidth={6} />
        {[-300, -160, 20, 220].map((x) => (
          <g key={x} transform={`translate(${x}, -50) rotate(${roll})`}>
            <circle r={50} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={8} />
            <line x1={-50} y1={0} x2={50} y2={0} stroke={PAL.ink} strokeWidth={6} />
            <line x1={0} y1={-50} x2={0} y2={50} stroke={PAL.ink} strokeWidth={6} />
          </g>
        ))}
      </g>
    );
  },
};

const plane: Def = {
  box: [620, 300],
  draw: ({frame, color, state, p}) => {
    const c = col(color, PAL.gold);
    const dive = state === 'crashing' ? p * 30 : Math.sin(frame * 0.1) * 3;
    return (
      <g transform={`translate(0, -150) rotate(${dive})`}>
        <rect x={-120} y={-120} width={300} height={22} rx={10} fill={c} stroke={PAL.ink} strokeWidth={7} />
        <rect x={-120} y={-10} width={300} height={22} rx={10} fill={c} stroke={PAL.ink} strokeWidth={7} />
        <line x1={-80} y1={-100} x2={-80} y2={-10} stroke={PAL.ink} strokeWidth={6} />
        <line x1={140} y1={-100} x2={140} y2={-10} stroke={PAL.ink} strokeWidth={6} />
        <path d="M -260 -40 Q -250 -80 -180 -70 L 220 -60 Q 260 -50 260 -30 Q 260 -10 220 -2 L -180 6 Q -250 10 -260 -40 Z" fill={PAL.crimson} stroke={PAL.ink} strokeWidth={8} />
        <path d="M -250 -60 L -290 -130 L -230 -120 L -200 -66 Z" fill={c} stroke={PAL.ink} strokeWidth={7} />
        <ellipse cx={270} cy={-30} rx={10} ry={70 * Math.abs(Math.sin(frame * 1.3))} fill={PAL.steel} stroke={PAL.ink} strokeWidth={4} />
        <circle cx={60} cy={-80} r={26} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
        {state === 'crashing' && <circle cx={-260} cy={-40} r={40 + (frame % 20)} fill="#5A5A5A" opacity={0.5} />}
      </g>
    );
  },
};

const balloon: Def = {
  box: [400, 640],
  draw: ({frame, color, color2}) => {
    const a = col(color, PAL.crimson);
    const b = col(color2, PAL.gold);
    const sway = Math.sin(frame * 0.05) * 3;
    return (
      <g transform={`rotate(${sway}, 0, -100)`}>
        <path d="M -160 -400 C -160 -640, 160 -640, 160 -400 C 160 -300, 60 -230, 40 -190 L -40 -190 C -60 -230, -160 -300, -160 -400 Z" fill={a} stroke={PAL.ink} strokeWidth={S} />
        <path d="M -60 -590 C -120 -480, -80 -300, -20 -195 L 20 -195 C 80 -300, 120 -480, 60 -590 Q 0 -610 -60 -590 Z" fill={b} stroke={PAL.ink} strokeWidth={6} />
        <line x1={-36} y1={-190} x2={-50} y2={-100} stroke={PAL.ink} strokeWidth={5} />
        <line x1={36} y1={-190} x2={50} y2={-100} stroke={PAL.ink} strokeWidth={5} />
        <rect x={-60} y={-100} width={120} height={90} rx={10} fill={PAL.wood} stroke={PAL.ink} strokeWidth={8} />
      </g>
    );
  },
};

const cannon: Def = {
  box: [460, 300],
  draw: ({frame, state, p}) => {
    const firing = state === 'firing';
    const recoil = firing ? Math.max(0, Math.sin(p * Math.PI * 3)) * -20 : 0;
    return (
      <g transform={`translate(${recoil}, 0)`}>
        <path d="M -150 -170 L 190 -230 L 200 -170 L -140 -110 Z" fill="#2A2830" stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
        <circle cx={-150} cy={-140} r={36} fill="#2A2830" stroke={PAL.ink} strokeWidth={S} />
        {[-80, 60].map((x) => (
          <g key={x} transform={`translate(${x}, -70)`}>
            <circle r={70} fill={PAL.wood} stroke={PAL.ink} strokeWidth={S} />
            {[0, 60, 120].map((a) => (
              <line key={a} x1={0} y1={0} x2={70 * Math.cos((a * Math.PI) / 180)} y2={70 * Math.sin((a * Math.PI) / 180)} stroke={PAL.ink} strokeWidth={6} />
            ))}
          </g>
        ))}
        {firing && (frame % 30) < 10 && (
          <g transform="translate(230, -210)">
            <circle r={60} fill={PAL.flame} stroke={PAL.ink} strokeWidth={6} />
            <circle r={30} fill={PAL.white} />
          </g>
        )}
      </g>
    );
  },
};

const crown: Def = {
  box: [320, 240],
  draw: ({frame}) => (
    <g transform={`translate(0, ${-40 + Math.sin(frame * 0.1) * 8})`}>
      <path d="M -140 0 L -160 -180 L -80 -100 L 0 -200 L 80 -100 L 160 -180 L 140 0 Z" fill={PAL.gold} stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
      {[-80, 0, 80].map((x, i) => (
        <circle key={x} cx={x} cy={-50} r={16} fill={[PAL.crimson, PAL.water, PAL.emerald][i]} stroke={PAL.ink} strokeWidth={5} />
      ))}
    </g>
  ),
};

const scroll: Def = {
  box: [420, 480],
  draw: ({label}) => (
    <g transform="translate(0, -20)">
      <rect x={-160} y={-420} width={320} height={380} fill={PAL.cream} stroke={PAL.ink} strokeWidth={S} />
      <rect x={-190} y={-450} width={380} height={44} rx={22} fill={PAL.sandDark} stroke={PAL.ink} strokeWidth={8} />
      <rect x={-190} y={-60} width={380} height={44} rx={22} fill={PAL.sandDark} stroke={PAL.ink} strokeWidth={8} />
      {label ? (
        <Label x={0} y={-220} t={label} size={38} fill={PAL.crimson} />
      ) : (
        [0, 1, 2, 3, 4].map((r) => <line key={r} x1={-120} y1={-360 + r * 60} x2={120 - (r % 2) * 50} y2={-360 + r * 60} stroke={PAL.ink} strokeWidth={6} opacity={0.5} />)
      )}
    </g>
  ),
};

const newspaper: Def = {
  box: [520, 640],
  draw: ({label, frame}) => (
    <g transform={`translate(0, -20) rotate(${-4 + Math.sin(frame * 0.05) * 1.5})`}>
      <rect x={-230} y={-600} width={460} height={580} fill="#F2EEE2" stroke={PAL.ink} strokeWidth={S} />
      <text x={0} y={-540} textAnchor="middle" fontFamily="DejaVu Serif, serif" fontSize={38} fontWeight={900} fill={PAL.ink}>
        THE DAILY NEWS
      </text>
      <line x1={-200} y1={-520} x2={200} y2={-520} stroke={PAL.ink} strokeWidth={5} />
      {(label ?? 'EXTRA! EXTRA!')
        .toUpperCase()
        .split(' ')
        .reduce<string[]>((acc, w) => {
          const last = acc[acc.length - 1];
          if (last && (last + ' ' + w).length <= 12) acc[acc.length - 1] = last + ' ' + w;
          else acc.push(w);
          return acc;
        }, [])
        .slice(0, 3)
        .map((ln, i) => (
          <text key={i} x={0} y={-450 + i * 64} textAnchor="middle" fontFamily={FONT} fontSize={54} fontWeight={900} fill={PAL.ink}>
            {ln}
          </text>
        ))}
      <rect x={-200} y={-250} width={180} height={200} fill="#CFC8B8" stroke={PAL.ink} strokeWidth={5} />
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <line key={r} x1={10} y1={-240 + r * 36} x2={200} y2={-240 + r * 36} stroke={PAL.ink} strokeWidth={5} opacity={0.4} />
      ))}
    </g>
  ),
};

const moneyBag: Def = {
  box: [320, 360],
  draw: ({label}) => (
    <g>
      <path d="M -60 -300 L 60 -300 L 30 -250 Q 150 -200 140 -80 Q 130 0 0 0 Q -130 0 -140 -80 Q -150 -200 -30 -250 Z" fill="#B59A5A" stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
      <path d="M -40 -255 L 40 -255" stroke={PAL.ink} strokeWidth={10} />
      <Label x={0} y={-90} t={label ?? '$'} size={label ? 44 : 110} fill={PAL.emerald} />
    </g>
  ),
};

const coins: Def = {
  box: [360, 220],
  draw: ({frame}) => (
    <g>
      {[
        [-100, 0],
        [-30, 0],
        [40, 0],
        [110, 0],
        [-65, -40],
        [5, -40],
        [75, -40],
        [-30, -80],
        [40, -80],
        [5, -120],
      ].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y - 24} rx={44} ry={22} fill={PAL.gold} stroke={PAL.ink} strokeWidth={6} />
          {i === 9 && <ellipse cx={x + 10} cy={y - 30} rx={10} ry={4} fill={PAL.white} opacity={0.5 + 0.5 * Math.sin(frame * 0.3)} />}
        </g>
      ))}
    </g>
  ),
};

const clock: Def = {
  box: [360, 380],
  draw: ({frame, state, p}) => {
    const spin = state === 'spinning' ? frame * 12 : p * 90;
    return (
      <g transform="translate(0, -180)">
        <circle r={160} fill={PAL.cream} stroke={PAL.ink} strokeWidth={S + 3} />
        {Array.from({length: 12}, (_, i) => (
          <line key={i} x1={0} y1={-130} x2={0} y2={-112} stroke={PAL.ink} strokeWidth={8} transform={`rotate(${i * 30})`} />
        ))}
        <line x1={0} y1={0} x2={0} y2={-80} stroke={PAL.ink} strokeWidth={14} strokeLinecap="round" transform={`rotate(${spin / 12 + 120})`} />
        <line x1={0} y1={0} x2={0} y2={-118} stroke={PAL.crimson} strokeWidth={9} strokeLinecap="round" transform={`rotate(${spin})`} />
        <circle r={12} fill={PAL.ink} />
      </g>
    );
  },
};

const bomb: Def = {
  box: [300, 340],
  draw: ({frame}) => (
    <g>
      <circle cx={0} cy={-130} r={120} fill="#2A2830" stroke={PAL.ink} strokeWidth={S} />
      <rect x={-30} y={-280} width={60} height={40} fill={PAL.steelDark} stroke={PAL.ink} strokeWidth={6} />
      <path d="M 0 -280 Q 30 -330 70 -310" fill="none" stroke={PAL.wood} strokeWidth={8} />
      <circle cx={70} cy={-310} r={14 + Math.sin(frame * 0.8) * 6} fill={PAL.flame} stroke={PAL.fire} strokeWidth={4} />
      <ellipse cx={-50} cy={-180} rx={22} ry={12} fill={PAL.white} opacity={0.3} />
    </g>
  ),
};

const trophy: Def = {
  box: [300, 380],
  draw: ({label}) => (
    <g>
      <rect x={-90} y={-60} width={180} height={60} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={S} />
      <rect x={-20} y={-130} width={40} height={70} fill={PAL.gold} stroke={PAL.ink} strokeWidth={7} />
      <path d="M -110 -340 L 110 -340 Q 110 -140 0 -130 Q -110 -140 -110 -340 Z" fill={PAL.gold} stroke={PAL.ink} strokeWidth={S} />
      <path d="M -110 -310 Q -170 -300 -150 -240 Q -130 -200 -90 -210 M 110 -310 Q 170 -300 150 -240 Q 130 -200 90 -210" fill="none" stroke={PAL.ink} strokeWidth={10} />
      <Label x={0} y={-24} t={label} size={26} />
    </g>
  ),
};

const medal: Def = {
  box: [240, 380],
  draw: ({frame, color}) => (
    <g transform={`rotate(${Math.sin(frame * 0.08) * 4}, 0, -360)`}>
      <path d="M -60 -360 L -10 -170 L 10 -170 L 60 -360 Z" fill={col(color, PAL.crimson)} stroke={PAL.ink} strokeWidth={7} />
      <circle cx={0} cy={-110} r={90} fill={PAL.gold} stroke={PAL.ink} strokeWidth={S} />
      <path d="M 0 -170 L 18 -128 L 62 -124 L 28 -96 L 40 -52 L 0 -76 L -40 -52 L -28 -96 L -62 -124 L -18 -128 Z" fill={PAL.flame} stroke={PAL.ink} strokeWidth={5} />
    </g>
  ),
};

const book: Def = {
  box: [380, 300],
  draw: ({color, label}) => (
    <g>
      <path d="M -170 -40 L 0 -10 L 170 -40 L 170 -260 L 0 -230 L -170 -260 Z" fill={PAL.cream} stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
      <path d="M 0 -230 L 0 -10" stroke={PAL.ink} strokeWidth={6} />
      <path d="M -180 -30 L 0 0 L 180 -30 L 180 -20 L 0 10 L -180 -20 Z" fill={col(color, PAL.crimson)} stroke={PAL.ink} strokeWidth={6} />
      {[0, 1, 2, 3].map((r) => (
        <g key={r}>
          <line x1={-140} y1={-210 + r * 40} x2={-30} y2={-200 + r * 40} stroke={PAL.ink} strokeWidth={5} opacity={0.4} />
          <line x1={30} y1={-200 + r * 40} x2={140} y2={-210 + r * 40} stroke={PAL.ink} strokeWidth={5} opacity={0.4} />
        </g>
      ))}
      <Label x={0} y={-280} t={label} size={34} />
    </g>
  ),
};

const letter: Def = {
  box: [420, 300],
  draw: ({label, frame}) => (
    <g transform={`translate(0, ${-20 + Math.sin(frame * 0.1) * 6})`}>
      <rect x={-190} y={-250} width={380} height={240} fill={PAL.cream} stroke={PAL.ink} strokeWidth={S} />
      <path d="M -190 -250 L 0 -110 L 190 -250" fill="none" stroke={PAL.ink} strokeWidth={8} />
      <circle cx={0} cy={-110} r={30} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={6} />
      <Label x={0} y={-280} t={label} size={34} />
    </g>
  ),
};

const bottle: Def = {
  box: [200, 400],
  draw: ({color, label}) => (
    <g>
      <path d="M -24 -380 L 24 -380 L 24 -290 Q 80 -260 80 -200 L 80 0 L -80 0 L -80 -200 Q -80 -260 -24 -290 Z" fill={col(color, '#3E7A4A')} stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" opacity={0.95} />
      <rect x={-28} y={-400} width={56} height={30} fill={PAL.wood} stroke={PAL.ink} strokeWidth={6} />
      <rect x={-80} y={-170} width={160} height={100} fill={PAL.cream} stroke={PAL.ink} strokeWidth={6} />
      <Label x={0} y={-108} t={label} size={26} fill={PAL.ink} />
    </g>
  ),
};

const tree: Def = {
  box: [420, 620],
  draw: ({frame, color, state}) => {
    const c = col(color, PAL.leaf);
    const sway = Math.sin(frame * 0.05) * 2;
    return (
      <g transform={`rotate(${sway}, 0, 0)`}>
        <path d="M -30 0 L -22 -260 L 22 -260 L 30 0 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={S} />
        {state === 'palm' ? (
          [-150, -70, 10, 90, 160].map((a, i) => (
            <path key={i} d={`M 0 -260 Q ${a} ${-380 + Math.abs(a) * 0.4} ${a * 1.4} ${-240 + Math.abs(a) * 0.3}`} fill="none" stroke={PAL.ink} strokeWidth={34} strokeLinecap="round" />
          ))
        ) : (
          <>
            <circle cx={-90} cy={-330} r={110} fill={c} stroke={PAL.ink} strokeWidth={S} />
            <circle cx={90} cy={-330} r={110} fill={c} stroke={PAL.ink} strokeWidth={S} />
            <circle cx={0} cy={-450} r={130} fill={c} stroke={PAL.ink} strokeWidth={S} />
          </>
        )}
        {state === 'palm' &&
          [-150, -70, 10, 90, 160].map((a, i) => (
            <path key={`g${i}`} d={`M 0 -260 Q ${a} ${-380 + Math.abs(a) * 0.4} ${a * 1.4} ${-240 + Math.abs(a) * 0.3}`} fill="none" stroke={PAL.leaf} strokeWidth={20} strokeLinecap="round" />
          ))}
      </g>
    );
  },
};

const rock: Def = {
  box: [420, 300],
  draw: ({color, label}) => (
    <g>
      <path d="M -190 0 L -170 -140 L -60 -240 L 80 -220 L 180 -110 L 190 0 Z" fill={col(color, '#8C8A86')} stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
      <path d="M -60 -240 L -20 -120 L 80 -220" fill="none" stroke={PAL.ink} strokeWidth={5} opacity={0.4} />
      <Label x={0} y={-70} t={label} size={34} />
    </g>
  ),
};

const sign: Def = {
  box: [520, 460],
  draw: ({color, label}) => {
    const c = col(color, PAL.cream);
    return (
      <g>
        <rect x={-16} y={-260} width={32} height={260} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={7} />
        <rect x={-230} y={-430} width={460} height={190} rx={14} fill={c} stroke={PAL.ink} strokeWidth={S + 2} />
        <text x={0} y={-318} textAnchor="middle" fontFamily={FONT} fontSize={(label ?? '').length > 12 ? 40 : 56} fontWeight={900} fill={c === PAL.cream ? PAL.crimson : PAL.cream} stroke={PAL.ink} strokeWidth={c === PAL.cream ? 0 : 8} paintOrder="stroke fill">
          {(label ?? 'NOTICE').slice(0, 18)}
        </text>
      </g>
    );
  },
};

const map: Def = {
  box: [480, 400],
  draw: ({frame}) => (
    <g transform="translate(0, -20)">
      <path d="M -220 -340 L -80 -360 L 60 -330 L 220 -360 L 220 -20 L 60 0 L -80 -30 L -220 0 Z" fill="#E8D7A8" stroke={PAL.ink} strokeWidth={S} strokeLinejoin="round" />
      <path d="M -180 -80 Q -100 -260 20 -180 Q 100 -120 150 -260" fill="none" stroke={PAL.crimson} strokeWidth={8} strokeDasharray="20 16" strokeDashoffset={-frame * 2} />
      <path d="M 130 -280 l 40 40 M 170 -280 l -40 40" stroke={PAL.crimson} strokeWidth={12} strokeLinecap="round" />
    </g>
  ),
};

const grave: Def = {
  box: [300, 380],
  draw: ({label}) => (
    <g>
      <path d="M -120 0 L -120 -230 Q -120 -340 0 -340 Q 120 -340 120 -230 L 120 0 Z" fill="#A8A6A0" stroke={PAL.ink} strokeWidth={S} />
      <Label x={0} y={-200} t={label ?? 'R.I.P.'} size={(label ?? '').length > 8 ? 30 : 46} fill={PAL.cream} />
      <rect x={-150} y={-12} width={300} height={24} rx={8} fill={PAL.leafDark} stroke={PAL.ink} strokeWidth={6} />
    </g>
  ),
};

const chest: Def = {
  box: [400, 320],
  draw: ({frame, state}) => {
    const open = state === 'open';
    return (
      <g>
        <rect x={-170} y={-170} width={340} height={170} fill={PAL.wood} stroke={PAL.ink} strokeWidth={S} />
        {open ? (
          <>
            <ellipse cx={0} cy={-170} rx={160} ry={30} fill={PAL.gold} stroke={PAL.ink} strokeWidth={6} />
            {[-60, 20, 80].map((x, i) => (
              <circle key={x} cx={x} cy={-190 - Math.abs(Math.sin(frame * 0.2 + i)) * 20} r={18} fill={PAL.flame} stroke={PAL.ink} strokeWidth={5} />
            ))}
            <path d="M -170 -170 L -150 -320 L 190 -320 L 170 -170 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={S} />
          </>
        ) : (
          <path d="M -170 -170 Q 0 -300 170 -170 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={S} />
        )}
        <rect x={-20} y={-190} width={40} height={50} fill={PAL.gold} stroke={PAL.ink} strokeWidth={6} />
      </g>
    );
  },
};

const flag: Def = {
  box: [360, 560],
  draw: ({frame, color, color2, label}) => (
    <g>
      <rect x={-130} y={-540} width={16} height={540} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
      <path
        d={`M -114 -530 Q ${-20} ${-560 + Math.sin(frame * 0.2) * 20} 80 -530 Q 140 ${-510 + Math.sin(frame * 0.2 + 1) * 20} 180 -530 L 180 -360 Q 140 ${-340 + Math.sin(frame * 0.2 + 1) * 20} 80 -360 Q -20 ${-390 + Math.sin(frame * 0.2) * 20} -114 -360 Z`}
        fill={col(color, PAL.crimson)}
        stroke={PAL.ink}
        strokeWidth={8}
      />
      <circle cx={34} cy={-445} r={40} fill={col(color2, PAL.cream)} stroke={PAL.ink} strokeWidth={5} />
      <Label x={34} y={-300} t={label} size={30} />
    </g>
  ),
};

const lightbulb: Def = {
  box: [240, 360],
  draw: ({frame}) => (
    <g transform="translate(0, -30)">
      {Array.from({length: 8}, (_, i) => (
        <line key={i} x1={0} y1={-200} x2={0} y2={-300} stroke={PAL.flame} strokeWidth={10} strokeLinecap="round" transform={`rotate(${i * 45}, 0, -200) translate(0, ${-20 - Math.abs(Math.sin(frame * 0.2)) * 20})`} opacity={0.8} />
      ))}
      <circle cx={0} cy={-200} r={100} fill={PAL.flame} stroke={PAL.ink} strokeWidth={S} />
      <rect x={-50} y={-110} width={100} height={70} rx={10} fill={PAL.steel} stroke={PAL.ink} strokeWidth={7} />
    </g>
  ),
};

const table: Def = {
  box: [560, 280],
  draw: ({color}) => (
    <g>
      <rect x={-260} y={-220} width={520} height={36} fill={col(color, PAL.wood)} stroke={PAL.ink} strokeWidth={S} />
      <rect x={-230} y={-184} width={30} height={184} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={7} />
      <rect x={200} y={-184} width={30} height={184} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={7} />
    </g>
  ),
};

const sword: Def = {
  box: [140, 460],
  draw: ({frame}) => (
    <g transform={`rotate(${Math.sin(frame * 0.1) * 6}, 0, -100)`}>
      <path d="M -18 -140 L -18 -440 L 0 -470 L 18 -440 L 18 -140 Z" fill="#D8DEE6" stroke={PAL.ink} strokeWidth={7} />
      <rect x={-70} y={-150} width={140} height={24} rx={8} fill={PAL.gold} stroke={PAL.ink} strokeWidth={6} />
      <rect x={-14} y={-126} width={28} height={100} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
      <circle cx={0} cy={-20} r={20} fill={PAL.gold} stroke={PAL.ink} strokeWidth={6} />
    </g>
  ),
};

const cake: Def = {
  box: [360, 360],
  draw: ({frame}) => (
    <g>
      <rect x={-150} y={-130} width={300} height={130} rx={14} fill={PAL.pink} stroke={PAL.ink} strokeWidth={S} />
      <rect x={-110} y={-230} width={220} height={100} rx={14} fill={PAL.cream} stroke={PAL.ink} strokeWidth={S} />
      <path d="M -150 -100 q 25 30 50 0 q 25 30 50 0 q 25 30 50 0 q 25 30 50 0 q 25 30 50 0 q 25 30 50 0" fill="none" stroke={PAL.white} strokeWidth={10} />
      {[-50, 0, 50].map((x, i) => (
        <g key={x}>
          <rect x={x - 8} y={-290} width={16} height={60} fill={PAL.water} stroke={PAL.ink} strokeWidth={4} />
          <ellipse cx={x} cy={-306 + Math.sin(frame * 0.5 + i) * 3} rx={10} ry={16} fill={PAL.flame} stroke={PAL.fire} strokeWidth={3} />
        </g>
      ))}
    </g>
  ),
};

const fort: Def = {
  box: [760, 620],
  draw: ({color, label, state, frame}) => {
    const c = col(color, '#C9A46A');
    const bastion = (x: number) => (
      <g key={x}>
        <path d={`M ${x - 80} 0 L ${x - 70} -400 L ${x + 70} -400 L ${x + 80} 0 Z`} fill={c} stroke={PAL.ink} strokeWidth={S} />
        <rect x={x - 70} y={-440} width={140} height={40} fill={c} stroke={PAL.ink} strokeWidth={7} />
        {/* chhatri: pillars + dome */}
        <rect x={x - 50} y={-520} width={14} height={80} fill={c} stroke={PAL.ink} strokeWidth={5} />
        <rect x={x + 36} y={-520} width={14} height={80} fill={c} stroke={PAL.ink} strokeWidth={5} />
        <path d={`M ${x - 64} -520 Q ${x} -610 ${x + 64} -520 Z`} fill={PAL.cream} stroke={PAL.ink} strokeWidth={7} />
        <path d={`M ${x} -600 L ${x} -630`} stroke={PAL.ink} strokeWidth={6} />
        <rect x={x - 12} y={-300} width={24} height={44} rx={12} fill={PAL.ink} />
      </g>
    );
    return (
      <g>
        <rect x={-300} y={-300} width={600} height={300} fill={c} stroke={PAL.ink} strokeWidth={S} />
        {[-280, -200, -120, -40, 40, 120, 200].map((x) => (
          <path key={x} d={`M ${x} -300 L ${x} -332 Q ${x + 30} -356 ${x + 60} -332 L ${x + 60} -300 Z`} fill={c} stroke={PAL.ink} strokeWidth={6} />
        ))}
        {bastion(-300)}
        {bastion(300)}
        <path d="M -80 0 L -80 -150 Q 0 -240 80 -150 L 80 0 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={S} />
        <path d="M -80 -150 Q 0 -240 80 -150" fill="none" stroke={PAL.gold} strokeWidth={6} />
        <path d={`M 300 -630 L 300 -720 L ${386 + Math.sin(frame * 0.2) * 8} -700 L 300 -680`} fill={PAL.fire} stroke={PAL.ink} strokeWidth={6} />
        <Label x={0} y={-250} t={label} size={38} />
        {state === 'fire' && <Flames x={-300} y={-450} s={1} frame={frame} />}
        {state === 'fire' && <Flames x={220} y={-320} s={0.8} frame={frame + 9} />}
      </g>
    );
  },
};

const temple: Def = {
  box: [460, 640],
  draw: ({color, label}) => {
    const c = col(color, '#D9A066');
    return (
      <g>
        <rect x={-200} y={-40} width={400} height={40} fill="#9A8B78" stroke={PAL.ink} strokeWidth={S} />
        <rect x={-160} y={-260} width={320} height={220} fill={c} stroke={PAL.ink} strokeWidth={S} />
        {/* shikhara (curved spire) */}
        <path d="M -130 -260 Q -120 -470 0 -560 Q 120 -470 130 -260 Z" fill={c} stroke={PAL.ink} strokeWidth={S} />
        {[-330, -400, -470].map((y, i) => (
          <path key={y} d={`M ${-118 + i * 24} ${y} Q 0 ${y - 22} ${118 - i * 24} ${y}`} fill="none" stroke={PAL.ink} strokeWidth={5} />
        ))}
        <ellipse cx={0} cy={-568} rx={34} ry={14} fill={PAL.gold} stroke={PAL.ink} strokeWidth={6} />
        <path d="M 0 -582 L 0 -630" stroke={PAL.ink} strokeWidth={6} />
        <path d="M 0 -630 L 52 -614 L 0 -598 Z" fill={PAL.fire} stroke={PAL.ink} strokeWidth={5} />
        <path d="M -50 -40 L -50 -160 Q 0 -220 50 -160 L 50 -40 Z" fill={PAL.ink} />
        {[-130, 104].map((x) => (
          <rect key={x} x={x} y={-250} width={26} height={210} fill={PAL.cream} stroke={PAL.ink} strokeWidth={5} />
        ))}
        <Label x={0} y={-200} t={label} size={34} />
      </g>
    );
  },
};

export const PROPS: Record<string, Def> = {
  fort,
  temple,
  ship,
  house,
  castle,
  tower,
  tank,
  barrel,
  car,
  train,
  plane,
  balloon,
  cannon,
  crown,
  scroll,
  newspaper,
  moneyBag,
  coins,
  clock,
  bomb,
  trophy,
  medal,
  book,
  letter,
  bottle,
  tree,
  rock,
  sign,
  map,
  grave,
  chest,
  flag,
  lightbulb,
  table,
  sword,
  cake,
};

export const PROP_KINDS = Object.keys(PROPS);

export const PropView: React.FC<{kind: string} & PropArgs> = ({kind, ...a}) => {
  const def = PROPS[kind];
  if (!def) return null;
  const [w, h] = def.box;
  return (
    <svg width={w} height={h} viewBox={`${-w / 2} ${-h + 20} ${w} ${h}`} style={{overflow: 'visible'}}>
      <ellipse cx={0} cy={6} rx={w * 0.38} ry={14} fill="rgba(20,18,24,0.25)" />
      {def.draw(a)}
    </svg>
  );
};

export {Flames};
