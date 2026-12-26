import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ArchivalScene, FilmFinish} from './lib/archival';
import {Backdrop} from './lib/backdrops';
import {PAL, clamp01} from './lib/pal';
import {Stage} from './lib/Stage';
import {BannerPill, ProgressBar, StatCard, SubtitleBar, Watermark} from './lib/ui';
import type {StatSpec} from './lib/types';
import {EPISODE, IMAGES, TIMELINE, TOTAL_FRAMES} from './generated/episode';

const ALL_SUBS = TIMELINE.flatMap((s) => s.subs);
const TRANSITION_FRAMES = 8;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

const ShotView: React.FC<{idx: number; frame: number; fps: number}> = ({idx, frame, fps}) => {
  const t = TIMELINE[idx];
  const shot = EPISODE.shots[idx];
  const img = IMAGES[shot.id];
  const age = Math.max(0, frame - t.from);
  const dur = Math.max(1, t.to - t.from);
  const p = clamp01(age / dur);
  const clauseStarts = t.clauseStarts.map((f) => f - t.from);

  // camera
  const cam = shot.camera ?? 'calm';
  const sec = frame / fps;
  let jolt = frame < 12 ? Math.exp(-frame * 0.35) * 0.5 : 0;
  for (const e of shot.effects ?? []) {
    if (e.kind !== 'explosion') continue;
    const at = Math.round((e.at ?? 0.3) * dur);
    const dt = age - at;
    if (dt >= 0 && dt < 16) jolt = Math.max(jolt, Math.exp(-dt * 0.3));
  }
  const sway = cam === 'shake' ? 1 : 0;
  const camX = sway * (5 * Math.sin(2 * Math.PI * 0.6 * sec) + 2.5 * Math.sin(2 * Math.PI * 1.3 * sec + 1)) + jolt * 10 * Math.sin(2 * Math.PI * 4 * sec);
  const camY = sway * (4 * Math.sin(2 * Math.PI * 0.8 * sec + 2) + 2 * Math.sin(2 * Math.PI * 1.1 * sec)) + jolt * 8 * Math.cos(2 * Math.PI * 5 * sec);
  const dir = idx % 2 === 0 ? 1 : -1;
  const bgX = interpolate(p, [0, 1], [38 * dir, -38 * dir]);
  const zoom =
    cam === 'zoom'
      ? interpolate(p, [0, 1], [1, 1.14])
      : cam === 'push'
        ? interpolate(p, [0, 1], [1.1, 1])
        : interpolate(p, [0, 1], [0.99, 1.045]);

  return (
    <AbsoluteFill style={{backgroundColor: '#142334', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${camX}px, ${camY}px)`}}>
        {img ? (
          <ArchivalScene img={img} shot={shot} idx={idx} frame={frame} age={age} dur={dur} p={p} clauseStarts={clauseStarts} fps={fps} />
        ) : (
          <>
            <Backdrop kind={shot.backdrop.kind} mode={shot.backdrop.mode} frame={frame} bgX={bgX} />
            <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: '50% 75%'}}>
              <Stage actors={shot.actors} props={shot.props} effects={shot.effects} c={{frame, age, dur, p, clauseStarts, fps}} />
            </div>
          </>
        )}
        {idx === 0 && frame < 10 && <AbsoluteFill style={{backgroundColor: PAL.gold, opacity: (10 - frame) * 0.04}} />}
      </div>
      <FilmFinish strong={!!img} />
    </AbsoluteFill>
  );
};

export const Episode: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const found = TIMELINE.findIndex((s) => frame >= s.from && frame < s.to);
  const idx = found === -1 ? TIMELINE.length - 1 : found;
  const t = TIMELINE[idx];
  const shot = EPISODE.shots[idx];
  const age = Math.max(0, frame - t.from);
  const clauseStarts = t.clauseStarts.map((f) => f - t.from);

  const inTransition = idx > 0 && age < TRANSITION_FRAMES;
  const tr = inTransition ? easeOutCubic(age / TRANSITION_FRAMES) : 1;
  const trKind = idx % 4;
  const trStyle: React.CSSProperties = !inTransition
    ? {}
    : trKind === 0
      ? {opacity: tr, transform: `scale(${1.04 - 0.04 * tr})`}
      : trKind === 1
        ? {clipPath: `inset(0 0 0 ${(1 - tr) * 100}%)`}
        : trKind === 2
          ? {clipPath: `inset(${(1 - tr) * 100}% 0 0 0)`}
          : {opacity: tr, transform: `translateX(${(1 - tr) * 44}px)`};

  const stats: StatSpec[] = shot.stat ? (Array.isArray(shot.stat) ? shot.stat : [shot.stat]) : [];
  let stat: StatSpec | undefined;
  let statAge = 0;
  for (const s of stats) {
    const st = s.clause !== undefined && clauseStarts[s.clause] !== undefined ? clauseStarts[s.clause] : 0;
    if (age >= st) {
      stat = s;
      statAge = age - st;
    }
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#142334', overflow: 'hidden'}}>
      <Audio src={staticFile('assets/audio.wav')} />
      {inTransition && <ShotView idx={idx - 1} frame={frame} fps={fps} />}
      <AbsoluteFill style={trStyle}>
        <ShotView idx={idx} frame={frame} fps={fps} />
      </AbsoluteFill>
      {stat && <StatCard key={`${idx}-${stat.l1}`} age={statAge} l1={stat.l1} l2={stat.l2} color={stat.color} />}
      {shot.banner && <BannerPill text={shot.banner.text} color={shot.banner.color} age={age} />}
      <ProgressBar frame={frame} total={TOTAL_FRAMES} />
      <Watermark />
      <SubtitleBar frame={frame} subs={ALL_SUBS} />
    </AbsoluteFill>
  );
};
