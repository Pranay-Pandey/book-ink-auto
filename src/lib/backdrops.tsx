import React from 'react';
import {PAL} from './pal';

export const BACKDROP_KINDS = [
  'city',
  'harbor',
  'ocean',
  'countryside',
  'desert',
  'snow',
  'forest',
  'interior',
  'palace',
  'lab',
  'night-sky',
  'mountains',
] as const;
export type BackdropKind = (typeof BACKDROP_KINDS)[number];

export const BACKDROP_MODES = ['day', 'dusk', 'night', 'storm', 'disaster'] as const;
export type BackdropMode = (typeof BACKDROP_MODES)[number];

/** Ground line: everything "stands" on y≈1250+. Front actors' feet sit ≈1580. */
export const GROUND_Y = 1250;

const SKY: Record<BackdropMode, [string, string, string]> = {
  day: ['#5E93C2', '#9CC6E0', '#F1E4C0'],
  dusk: ['#3B2E5A', '#C0567A', '#F4B26A'],
  night: ['#0B1026', '#1C2A4A', '#3A4A6A'],
  storm: ['#2B3038', '#4D5560', '#8A8F96'],
  disaster: ['#2A1408', '#7A3A17', '#D0843E'],
};

const W = 1080;
const H = 1920;

const Sky: React.FC<{mode: BackdropMode; id: string; bgX: number; frame: number}> = ({mode, id, bgX, frame}) => {
  const s = SKY[mode];
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={s[0]} />
          <stop offset="60%" stopColor={s[1]} />
          <stop offset="100%" stopColor={s[2]} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
      {mode === 'night' ? (
        <>
          {Array.from({length: 46}, (_, i) => {
            const x = (i * 197) % W;
            const y = 80 + ((i * 131) % 900);
            const tw = 0.4 + 0.6 * Math.abs(Math.sin(frame * 0.05 + i));
            return <circle key={i} cx={x} cy={y} r={i % 5 === 0 ? 4 : 2.5} fill="#FFF6D8" opacity={tw} />;
          })}
          <circle cx={800 + bgX * 0.15} cy={520} r={70} fill="#F4EBC8" stroke={PAL.ink} strokeWidth={6} />
          <circle cx={826 + bgX * 0.15} cy={500} r={14} fill="#D9CFA8" />
        </>
      ) : mode === 'storm' ? (
        <>
          {[0, 1, 2, 3].map((k) => (
            <ellipse key={k} cx={((k * 330 + frame * 0.6 + bgX * 0.2) % 1500) - 200} cy={330 + (k % 2) * 140} rx={260} ry={80} fill="#3A3F48" opacity={0.85} />
          ))}
        </>
      ) : (
        <circle cx={830 + bgX * 0.2} cy={mode === 'dusk' ? 900 : 470} r={85} fill={PAL.gold} opacity={mode === 'disaster' ? 0.25 : 0.7} />
      )}
      {mode !== 'night' && mode !== 'storm' &&
        [0, 1, 2].map((k) => (
          <g key={k} transform={`translate(${((k * 420 + frame * 0.35 + bgX * 0.15) % 1500) - 250}, ${250 + k * 120})`} opacity={0.75}>
            <ellipse cx={0} cy={0} rx={110} ry={34} fill={mode === 'disaster' ? '#8A5A3A' : '#F7F2E6'} />
            <ellipse cx={-50} cy={-18} rx={60} ry={30} fill={mode === 'disaster' ? '#8A5A3A' : '#F7F2E6'} />
          </g>
        ))}
    </>
  );
};

const windowLit = (mode: BackdropMode) => (mode === 'night' || mode === 'dusk' ? '#F6D77A' : mode === 'disaster' ? '#E8A14A' : '#E9D9AE');
const dim = (mode: BackdropMode) => (mode === 'night' ? 0.55 : mode === 'storm' ? 0.75 : 1);

const City: React.FC<P> = ({frame, bgX, mode}) => (
  <>
    <g transform={`translate(${bgX * 0.3}, 0)`} opacity={dim(mode)}>
      {[
        [-100, 820, 170],
        [70, 760, 150],
        [220, 850, 200],
        [430, 780, 130],
        [560, 740, 160],
        [720, 830, 190],
        [910, 770, 170],
        [1080, 820, 150],
      ].map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={GROUND_Y - y} fill={i % 2 ? PAL.brickDark : '#7E3D2A'} stroke={PAL.ink} strokeWidth={6} />
          {Array.from({length: 4}, (_, r) =>
            Array.from({length: Math.floor(w / 50)}, (_, c) => (
              <rect key={`${r}-${c}`} x={x + 16 + c * 48} y={y + 30 + r * 80} width={22} height={34} fill={windowLit(mode)} opacity={0.75} />
            ))
          )}
        </g>
      ))}
      <path d="M 600 740 L 640 580 L 680 740 Z" fill="#E9E2D0" stroke={PAL.ink} strokeWidth={6} />
    </g>
    <g transform={`translate(${bgX * 0.6}, 0)`}>
      {[
        [-160, 980, 260, '#C9A27A'],
        [120, 1020, 230, '#A8B5A0'],
        [370, 960, 280, '#D8C29A'],
        [670, 1010, 240, '#B88A6A'],
        [930, 970, 260, '#A8B5A0'],
      ].map(([x, y, w, c], i) => (
        <g key={i}>
          <rect x={x as number} y={y as number} width={w as number} height={GROUND_Y - (y as number) + 10} fill={c as string} stroke={PAL.ink} strokeWidth={8} />
          <rect x={(x as number) - 10} y={(y as number) - 22} width={(w as number) + 20} height={26} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
          {[0, 1].map((r) =>
            [0, 1, 2].map((c2) => (
              <rect key={`${r}${c2}`} x={(x as number) + 26 + c2 * ((w as number) / 3.2)} y={(y as number) + 40 + r * 90} width={42} height={56} fill={windowLit(mode)} stroke={PAL.ink} strokeWidth={5} />
            ))
          )}
        </g>
      ))}
    </g>
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill={mode === 'disaster' ? '#6B4A30' : '#8D8072'} stroke={PAL.ink} strokeWidth={9} />
    <rect x={-20} y={GROUND_Y} width={W + 40} height={40} fill="#B8AC9A" stroke={PAL.ink} strokeWidth={6} />
    {Array.from({length: 5}, (_, r) =>
      Array.from({length: 12}, (_, c) => (
        <ellipse key={`${r}-${c}`} cx={((((c * 110 + (r % 2) * 55 + bgX * 1.2) % 1300) + 1300) % 1300) - 60} cy={GROUND_Y + 120 + r * 120} rx={42} ry={16} fill="none" stroke={PAL.ink} strokeWidth={3} opacity={0.25} />
      ))
    )}
  </>
);

const SeaBand: React.FC<{frame: number; bgX: number; top: number; mode: BackdropMode}> = ({frame, bgX, top, mode}) => (
  <>
    <rect x={-20} y={top} width={W + 40} height={H - top} fill={mode === 'storm' ? '#233846' : mode === 'night' ? '#14243A' : PAL.sea} stroke={PAL.ink} strokeWidth={7} />
    {Array.from({length: 9}, (_, r) => (
      <g key={r} transform={`translate(${(((bgX * (0.4 + r * 0.12) + Math.sin(frame * 0.05 + r) * 30) % 220) + 220) % 220 - 220}, ${top + 40 + r * ((H - top) / 9)})`}>
        {Array.from({length: 8}, (_, c) => (
          <path key={c} d={`M ${c * 220} 0 q 30 -${mode === 'storm' ? 26 : 14} 60 0 q 30 ${mode === 'storm' ? 26 : 14} 60 0`} fill="none" stroke={PAL.waterHi} strokeWidth={5} strokeLinecap="round" opacity={0.45} />
        ))}
      </g>
    ))}
  </>
);

const Harbor: React.FC<P> = ({frame, bgX, mode}) => (
  <>
    <g transform={`translate(${bgX * 0.25}, 0)`} opacity={dim(mode)}>
      {[
        [-60, 880, 140],
        [100, 840, 120],
        [250, 900, 160],
        [800, 860, 130],
        [950, 900, 160],
      ].map(([x, y, w], i) => (
        <rect key={i} x={x} y={y} width={w} height={1020 - y} fill={i % 2 ? '#7E3D2A' : '#A8B5A0'} stroke={PAL.ink} strokeWidth={6} />
      ))}
      <rect x={520} y={760} width={60} height={260} fill={PAL.cream} stroke={PAL.ink} strokeWidth={6} />
      <path d="M 510 760 L 550 700 L 590 760 Z" fill={PAL.crimson} stroke={PAL.ink} strokeWidth={6} />
    </g>
    <SeaBand frame={frame} bgX={bgX} top={1020} mode={mode} />
    <g transform={`translate(${bgX * 0.9}, 0)`}>
      <rect x={-200} y={GROUND_Y + 60} width={1500} height={H} fill={PAL.wood} stroke={PAL.ink} strokeWidth={9} />
      {Array.from({length: 16}, (_, i) => (
        <line key={i} x1={-200 + i * 100} y1={GROUND_Y + 60} x2={-200 + i * 100} y2={H} stroke={PAL.woodDark} strokeWidth={5} />
      ))}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={-140 + i * 200} y={GROUND_Y + 20} width={30} height={60} rx={8} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
      ))}
    </g>
  </>
);

const Ocean: React.FC<P> = ({frame, bgX, mode}) => (
  <>
    <SeaBand frame={frame} bgX={bgX} top={1060} mode={mode} />
  </>
);

const Hills: React.FC<{bgX: number; mode: BackdropMode; c1: string; c2: string}> = ({bgX, mode, c1, c2}) => (
  <>
    <path transform={`translate(${bgX * 0.3}, 0)`} d={`M -200 1080 Q 150 880 480 1060 Q 760 900 1300 1050 L 1300 ${GROUND_Y + 40} L -200 ${GROUND_Y + 40} Z`} fill={c1} stroke={PAL.ink} strokeWidth={7} opacity={dim(mode)} />
    <path transform={`translate(${bgX * 0.55}, 0)`} d={`M -200 1180 Q 260 1040 640 1170 Q 940 1080 1300 1160 L 1300 ${GROUND_Y + 40} L -200 ${GROUND_Y + 40} Z`} fill={c2} stroke={PAL.ink} strokeWidth={7} opacity={dim(mode)} />
  </>
);

const Countryside: React.FC<P> = ({bgX, mode}) => (
  <>
    <Hills bgX={bgX} mode={mode} c1="#7FA65A" c2="#5E8C45" />
    <g transform={`translate(${bgX * 0.55 + 760}, 1060)`} opacity={dim(mode)}>
      <rect x={0} y={0} width={170} height={120} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={7} />
      <path d="M -16 4 L 85 -70 L 186 4 Z" fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={7} />
      <rect x={66} y={50} width={40} height={70} fill={PAL.cream} stroke={PAL.ink} strokeWidth={5} />
    </g>
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill={mode === 'disaster' ? '#6E5A33' : '#6FA04E'} stroke={PAL.ink} strokeWidth={9} />
    <g transform={`translate(${((bgX * 1.0) % 120)}, 0)`}>
      {Array.from({length: 12}, (_, i) => (
        <g key={i}>
          <rect x={-120 + i * 120} y={GROUND_Y - 60} width={16} height={80} fill={PAL.wood} stroke={PAL.ink} strokeWidth={5} />
        </g>
      ))}
      <rect x={-140} y={GROUND_Y - 44} width={1500} height={12} fill={PAL.wood} stroke={PAL.ink} strokeWidth={4} />
      <rect x={-140} y={GROUND_Y - 14} width={1500} height={12} fill={PAL.wood} stroke={PAL.ink} strokeWidth={4} />
    </g>
    {Array.from({length: 22}, (_, i) => (
      <path key={i} d={`M ${(i * 97 + bgX * 1.2 + 2000) % 1150 - 40} ${GROUND_Y + 120 + (i % 5) * 110} l 8 -26 l 8 26`} fill="none" stroke={PAL.leafDark} strokeWidth={5} />
    ))}
  </>
);

const Desert: React.FC<P> = ({bgX, mode}) => (
  <>
    <g transform={`translate(${bgX * 0.25}, 0)`} opacity={dim(mode)}>
      <path d="M 120 1100 L 260 880 L 400 1100 Z" fill={PAL.sandDark} stroke={PAL.ink} strokeWidth={7} />
      <path d="M 330 1100 L 430 950 L 530 1100 Z" fill={PAL.sand} stroke={PAL.ink} strokeWidth={7} />
    </g>
    <Hills bgX={bgX} mode={mode} c1={PAL.sandDark} c2={PAL.sand} />
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill="#E8CB8A" stroke={PAL.ink} strokeWidth={9} />
    <g transform={`translate(${bgX * 0.8 + 880}, ${GROUND_Y})`}>
      <rect x={-12} y={-200} width={24} height={200} fill={PAL.leafDark} stroke={PAL.ink} strokeWidth={6} rx={10} />
      <path d="M -12 -120 q -50 0 -50 -50 l 0 -20" fill="none" stroke={PAL.ink} strokeWidth={26} strokeLinecap="round" />
      <path d="M -12 -120 q -50 0 -50 -50 l 0 -20" fill="none" stroke={PAL.leafDark} strokeWidth={14} strokeLinecap="round" />
    </g>
    {Array.from({length: 10}, (_, i) => (
      <path key={i} d={`M ${(i * 131 + bgX * 1.1 + 2000) % 1150 - 40} ${GROUND_Y + 150 + (i % 4) * 140} q 40 -14 80 0`} fill="none" stroke={PAL.sandDark} strokeWidth={5} />
    ))}
  </>
);

const Pine: React.FC<{x: number; y: number; s: number; snow?: boolean; c?: string}> = ({x, y, s, snow, c = PAL.leafDark}) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <rect x={-14} y={-40} width={28} height={50} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
    <path d="M 0 -300 L 90 -40 L -90 -40 Z" fill={c} stroke={PAL.ink} strokeWidth={8} strokeLinejoin="round" />
    <path d="M 0 -380 L 70 -170 L -70 -170 Z" fill={c} stroke={PAL.ink} strokeWidth={8} strokeLinejoin="round" />
    {snow && <path d="M 0 -380 L 30 -290 Q 0 -270 -30 -290 Z" fill={PAL.snow} />}
  </g>
);

const Snow: React.FC<P> = ({bgX, mode}) => (
  <>
    <g transform={`translate(${bgX * 0.2}, 0)`} opacity={dim(mode)}>
      <path d="M -150 1120 L 200 640 L 560 1120 Z" fill="#8FA3B8" stroke={PAL.ink} strokeWidth={8} strokeLinejoin="round" />
      <path d="M 200 640 L 280 750 L 230 730 L 190 770 L 150 720 L 120 750 Z" fill={PAL.snow} stroke={PAL.ink} strokeWidth={5} />
      <path d="M 380 1120 L 760 560 L 1200 1120 Z" fill="#7E93AA" stroke={PAL.ink} strokeWidth={8} strokeLinejoin="round" />
      <path d="M 760 560 L 850 690 L 800 670 L 750 710 L 710 660 L 670 690 Z" fill={PAL.snow} stroke={PAL.ink} strokeWidth={5} />
    </g>
    <g transform={`translate(${bgX * 0.5}, 0)`}>
      {[60, 240, 420, 820, 1000].map((x, i) => (
        <Pine key={x} x={x} y={GROUND_Y + 10} s={0.55 + (i % 2) * 0.15} snow />
      ))}
    </g>
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill={PAL.snow} stroke={PAL.ink} strokeWidth={9} />
    {Array.from({length: 8}, (_, i) => (
      <path key={i} d={`M ${(i * 151 + bgX * 1.1 + 2000) % 1150 - 40} ${GROUND_Y + 160 + (i % 4) * 130} q 50 -16 100 0`} fill="none" stroke={PAL.ice} strokeWidth={6} />
    ))}
  </>
);

const Forest: React.FC<P> = ({bgX, mode}) => (
  <>
    <g transform={`translate(${bgX * 0.25}, 0)`} opacity={dim(mode) * 0.85}>
      {Array.from({length: 9}, (_, i) => (
        <Pine key={i} x={-60 + i * 150} y={1150} s={0.7} c="#3D6B4A" />
      ))}
    </g>
    <g transform={`translate(${bgX * 0.55}, 0)`} opacity={dim(mode)}>
      {Array.from({length: 7}, (_, i) => (
        <Pine key={i} x={-20 + i * 190} y={GROUND_Y + 20} s={0.95} />
      ))}
    </g>
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill={mode === 'disaster' ? '#4E3A22' : '#4F7A3A'} stroke={PAL.ink} strokeWidth={9} />
    {Array.from({length: 14}, (_, i) => (
      <ellipse key={i} cx={(i * 113 + bgX * 1.2 + 2000) % 1150 - 40} cy={GROUND_Y + 140 + (i % 5) * 110} rx={30} ry={10} fill={PAL.leafDark} opacity={0.6} />
    ))}
  </>
);

const Room: React.FC<P & {wall: string; trim: string; floor: string}> = ({frame, bgX, mode, wall, trim, floor}) => (
  <>
    <rect width={W} height={H} fill={wall} />
    {Array.from({length: 12}, (_, i) => (
      <line key={i} x1={(i * 100 + bgX * 0.3 + 1200) % 1200 - 60} y1={0} x2={(i * 100 + bgX * 0.3 + 1200) % 1200 - 60} y2={GROUND_Y} stroke={PAL.ink} strokeWidth={3} opacity={0.08} />
    ))}
    <g transform={`translate(${bgX * 0.4}, 0)`}>
      <rect x={640} y={560} width={300} height={380} fill={SKY[mode === 'disaster' ? 'disaster' : mode][1]} stroke={PAL.ink} strokeWidth={12} />
      <line x1={790} y1={560} x2={790} y2={940} stroke={PAL.ink} strokeWidth={9} />
      <line x1={640} y1={750} x2={940} y2={750} stroke={PAL.ink} strokeWidth={9} />
      <rect x={620} y={940} width={340} height={26} fill={trim} stroke={PAL.ink} strokeWidth={7} />
      <rect x={140} y={620} width={240} height={190} fill={PAL.cream} stroke={trim} strokeWidth={18} />
      <rect x={140} y={620} width={240} height={190} fill="none" stroke={PAL.ink} strokeWidth={5} />
      <path d={`M 170 780 L 240 690 L 290 750 L 320 720 L 360 780 Z`} fill={PAL.leaf} opacity={0.7} />
    </g>
    <rect x={-20} y={GROUND_Y - 30} width={W + 40} height={36} fill={trim} stroke={PAL.ink} strokeWidth={7} />
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill={floor} stroke={PAL.ink} strokeWidth={9} />
    {Array.from({length: 8}, (_, i) => (
      <line key={i} x1={-20} y1={GROUND_Y + 60 + i * 90} x2={W + 20} y2={GROUND_Y + 60 + i * 90} stroke={PAL.ink} strokeWidth={4} opacity={0.25} />
    ))}
    {mode === 'night' && <rect width={W} height={H} fill="#0B1026" opacity={0.35} />}
    {frame < 0 && null}
  </>
);

const Interior: React.FC<P> = (p) => <Room {...p} wall="#D9C7A0" trim={PAL.woodDark} floor={PAL.wood} />;

const Palace: React.FC<P> = ({bgX, mode}) => (
  <>
    <rect width={W} height={H} fill="#7A2B34" />
    <g transform={`translate(${bgX * 0.4}, 0)`}>
      {[-40, 260, 560, 860, 1160].map((x) => (
        <g key={x}>
          <rect x={x} y={420} width={90} height={GROUND_Y - 420} fill="#EADBB8" stroke={PAL.ink} strokeWidth={8} />
          <rect x={x - 20} y={400} width={130} height={36} fill={PAL.gold} stroke={PAL.ink} strokeWidth={7} />
          <rect x={x - 20} y={GROUND_Y - 40} width={130} height={40} fill={PAL.gold} stroke={PAL.ink} strokeWidth={7} />
        </g>
      ))}
      {[110, 410, 710, 1010].map((x) => (
        <path key={x} d={`M ${x} 460 q 75 120 150 0`} fill="none" stroke={PAL.gold} strokeWidth={10} />
      ))}
    </g>
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill="#C9B48A" stroke={PAL.ink} strokeWidth={9} />
    <path d={`M 360 ${GROUND_Y} L 720 ${GROUND_Y} L 900 ${H} L 180 ${H} Z`} fill={PAL.crimson} stroke={PAL.ink} strokeWidth={8} />
    <path d={`M 380 ${GROUND_Y} L 700 ${GROUND_Y} L 860 ${H} L 220 ${H} Z`} fill="none" stroke={PAL.gold} strokeWidth={6} />
    {mode === 'night' && <rect width={W} height={H} fill="#0B1026" opacity={0.35} />}
  </>
);

const Lab: React.FC<P> = (p) => (
  <>
    <Room {...p} wall="#B9C9C4" trim="#4A5A5E" floor="#7D8A8C" />
    <g transform={`translate(${p.bgX * 0.4}, 0)`}>
      <rect x={60} y={900} width={460} height={20} fill={PAL.woodDark} stroke={PAL.ink} strokeWidth={6} />
      {[100, 200, 300, 420].map((x, i) => (
        <g key={x} transform={`translate(${x}, 900)`}>
          <path d="M -18 -110 L -18 -60 L -46 0 L 46 0 L 18 -60 L 18 -110 Z" fill={['#7FD1B9', '#E98AA8', '#F4C543', '#9BD0EA'][i]} stroke={PAL.ink} strokeWidth={6} opacity={0.9} />
          <circle cx={6} cy={-30 - ((p.frame * 1.5 + i * 20) % 50)} r={5} fill={PAL.white} opacity={0.7} />
        </g>
      ))}
    </g>
  </>
);

const NightSky: React.FC<P> = ({bgX}) => (
  <>
    <path transform={`translate(${bgX * 0.4}, 0)`} d={`M -200 ${GROUND_Y + 20} Q 200 1080 560 ${GROUND_Y - 30} Q 900 1120 1300 ${GROUND_Y} L 1300 ${H} L -200 ${H} Z`} fill="#1B2438" stroke={PAL.ink} strokeWidth={7} />
    <rect x={-20} y={GROUND_Y + 30} width={W + 40} height={H} fill="#22304A" stroke={PAL.ink} strokeWidth={9} />
  </>
);

type P = {frame: number; bgX: number; mode: BackdropMode};

const Mountains: React.FC<P> = ({bgX, mode}) => (
  <>
    {/* far snowy range */}
    <g transform={`translate(${bgX * 0.12}, 0)`} opacity={dim(mode) * 0.9}>
      <path d="M -200 1000 L 60 640 L 250 860 L 470 560 L 700 840 L 900 620 L 1300 1000 Z" fill="#9AA6B8" stroke={PAL.ink} strokeWidth={7} strokeLinejoin="round" />
      <path d="M 60 640 L 120 724 L 80 712 L 40 744 L 20 700 Z M 470 560 L 540 660 L 490 645 L 450 690 L 410 640 Z M 900 620 L 970 712 L 920 700 L 880 736 L 850 690 Z" fill={PAL.snow} stroke={PAL.ink} strokeWidth={4} />
    </g>
    {/* rocky ridges */}
    <g transform={`translate(${bgX * 0.3}, 0)`} opacity={dim(mode)}>
      <path d="M -200 1120 L 120 820 L 330 990 L 560 760 L 800 1000 L 1000 840 L 1300 1120 Z" fill="#9B7E5A" stroke={PAL.ink} strokeWidth={8} strokeLinejoin="round" />
      <path d="M 120 820 L 170 900 M 560 760 L 610 860 L 590 900 M 1000 840 L 1040 920" stroke={PAL.ink} strokeWidth={5} fill="none" />
    </g>
    <path transform={`translate(${bgX * 0.55}, 0)`} d={`M -200 1190 Q 200 1070 520 1180 Q 860 1090 1300 1170 L 1300 ${GROUND_Y + 40} L -200 ${GROUND_Y + 40} Z`} fill="#7A6246" stroke={PAL.ink} strokeWidth={7} opacity={dim(mode)} />
    <rect x={-20} y={GROUND_Y} width={W + 40} height={H - GROUND_Y} fill={mode === 'disaster' ? '#5E4A33' : '#A88B62'} stroke={PAL.ink} strokeWidth={9} />
    {Array.from({length: 12}, (_, i) => (
      <ellipse key={i} cx={(i * 113 + bgX * 1.1 + 2000) % 1150 - 40} cy={GROUND_Y + 110 + (i % 5) * 120} rx={26 + (i % 3) * 10} ry={12} fill="#8A7050" stroke={PAL.ink} strokeWidth={4} />
    ))}
  </>
);

export const Backdrop: React.FC<{kind: string; mode?: string; frame: number; bgX: number}> = ({kind, mode, frame, bgX}) => {
  const m: BackdropMode = (BACKDROP_MODES as readonly string[]).includes(mode ?? '') ? (mode as BackdropMode) : 'day';
  const k: BackdropKind = (BACKDROP_KINDS as readonly string[]).includes(kind) ? (kind as BackdropKind) : 'city';
  const indoor = k === 'interior' || k === 'palace' || k === 'lab';
  const sceneMode: BackdropMode = k === 'night-sky' ? 'night' : m;
  const props: P = {frame, bgX, mode: sceneMode};
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
      {!indoor && <Sky mode={sceneMode} id={`sky-${k}`} bgX={bgX} frame={frame} />}
      {k === 'city' && <City {...props} />}
      {k === 'harbor' && <Harbor {...props} />}
      {k === 'ocean' && <Ocean {...props} />}
      {k === 'countryside' && <Countryside {...props} />}
      {k === 'desert' && <Desert {...props} />}
      {k === 'snow' && <Snow {...props} />}
      {k === 'forest' && <Forest {...props} />}
      {k === 'interior' && <Interior {...props} />}
      {k === 'palace' && <Palace {...props} />}
      {k === 'lab' && <Lab {...props} />}
      {k === 'night-sky' && <NightSky {...props} />}
      {k === 'mountains' && <Mountains {...props} />}
      {m === 'disaster' && <rect width={W} height={H} fill="#7A3A17" opacity={0.12} />}
    </svg>
  );
};
