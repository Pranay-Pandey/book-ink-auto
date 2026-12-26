import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, staticFile} from 'remotion';
import {Stage} from './Stage';
import {FONT, PAL, clamp01} from './pal';
import type {ShotImage, ShotSpec} from './types';

// Effects that read as overlays on top of a real picture (ground-based cartoon ones like flood/fire are skipped).
// Explosions become a warm flash (the camera jolt in Episode.tsx still happens).
const OVERLAY_FX = new Set(['rain', 'snow', 'lightning', 'spotlight']);

const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** Floating dust in the projector beam: cheap, deterministic, slow. */
const Dust: React.FC<{frame: number; seed: number; n?: number}> = ({frame, seed, n = 22}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const r = (k: string) => random(`${seed}-${i}-${k}`);
      const speed = 0.4 + r('s') * 0.85;
      const y = (((r('y') * 1920 - frame * speed) % 1920) + 1920) % 1920;
      const x = r('x') * 1080 + Math.sin(frame / (36 + r('w') * 48) + r('p') * 6) * 26;
      const size = 3 + r('z') * 7;
      const op = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(frame / (12 + r('f') * 20) + i));
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%', background: 'radial-gradient(circle, #FFF4D6 0%, rgba(255,244,214,0) 70%)', opacity: op}} />;
    })}
  </>
);

/**
 * A shot illustrated with a real archival picture: blurred backdrop + 2.5D Ken Burns on the picture itself
 * (framed "print" for landscape images, full-bleed for tall ones), projector light beam, sheen, and dust.
 */
export const ArchivalScene: React.FC<{img: ShotImage; shot: ShotSpec; idx: number; frame: number; age: number; dur: number; p: number; clauseStarts: number[]; fps: number}> = ({
  img,
  shot,
  idx,
  frame,
  age,
  dur,
  p,
  clauseStarts,
  fps,
}) => {
  const dir = idx % 2 === 0 ? 1 : -1;
  const enter = spring({frame: age, fps, config: {damping: 15, stiffness: 115}});
  const kbProg = ease(p * 0.9 + 0.1 * enter);
  const kbMode = idx % 3;
  const kb =
    kbMode === 0
      ? interpolate(kbProg, [0, 1], [1.0, 1.14])
      : kbMode === 1
        ? interpolate(kbProg, [0, 1], [1.14, 1.01])
        : interpolate(kbProg, [0, 1], [1.03, 1.12]);
  const fx = (shot.effects ?? []).filter((e) => OVERLAY_FX.has(e.kind));
  let flash = 0;
  for (const e of shot.effects ?? []) {
    if (e.kind !== 'explosion') continue;
    const base = e.clause !== undefined && clauseStarts[e.clause] !== undefined ? clauseStarts[e.clause] : 0;
    const dt = age - (base + Math.round((e.at ?? 0.3) * (dur - base)));
    if (dt >= 0 && dt < 14) flash = Math.max(flash, 0.55 * Math.exp(-dt * 0.3));
  }
  const leakX = interpolate(p, [0, 1], [dir > 0 ? 120 : 960, dir > 0 ? 900 : 180]);
  const flicker = 0.025 * Math.sin(frame * 0.7) + 0.015 * Math.cos(frame * 1.9);

  let picture: React.ReactNode;
  if (img.layout === 'full') {
    const panY = interpolate(p, [0, 1], [-22, 22]) * dir;
    const panX = kbMode === 2 ? interpolate(p, [0, 1], [-18, 18]) * dir : 0;
    picture = (
      <AbsoluteFill style={{transform: `scale(${1.04 * kb}) translate(${panX}px, ${panY}px)`, transformOrigin: dir > 0 ? '40% 40%' : '60% 55%'}}>
        <Img src={staticFile(img.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
    );
  } else {
    const ar = img.w / Math.max(1, img.h);
    let w = 1000;
    let h = Math.max(880, w / ar);
    if (h > 1060) {
      h = 1060;
      w = Math.min(1000, h * ar);
    }
    const cy = 1000;
    const rot = interpolate(enter, [0, 1], [dir * 4.5, dir * 1.1]) + dir * 0.6 * Math.sin(p * Math.PI);
    const tiltY = interpolate(p, [0, 1], [-3.5 * dir, 3.5 * dir]);
    const tiltX = interpolate(p, [0, 1], [2.2, -1.8]);
    const lift = interpolate(enter, [0, 1], [96, 0]);
    const overflow = Math.max(0, h * ar - w) / 2;
    const pan = interpolate(p, [0, 1], [-1, 1]) * dir * Math.min(overflow * 0.85, 160) + interpolate(p, [0, 1], [-1, 1]) * dir * 12;
    const sheenX = interpolate(clamp01(age / 32), [0, 1], [-120, 140]);
    picture = (
      <div
        style={{
          position: 'absolute',
          left: 540 - w / 2 - 14,
          top: cy - h / 2 - 14 + lift,
          width: w + 28,
          height: h + 28,
          background: PAL.cream,
          border: `6px solid ${PAL.ink}`,
          borderRadius: 10,
          boxShadow: '14px 18px 0 rgba(10,8,6,0.65)',
          transform: `perspective(1400px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) rotate(${rot}deg) scale(${0.92 + 0.08 * enter})`,
          opacity: clamp01(age / 5),
          padding: 8,
          boxSizing: 'border-box',
        }}
      >
        <div style={{width: '100%', height: '100%', overflow: 'hidden', borderRadius: 4, position: 'relative'}}>
          <Img src={staticFile(img.src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${kb}) translateX(${pan}px)`}} />
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 75% at 50% 50%, rgba(20,18,24,0) 58%, rgba(20,18,24,0.48) 100%)'}} />
          {age < 34 && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(115deg, rgba(255,244,214,0) 30%, rgba(255,244,214,0.22) 50%, rgba(255,244,214,0) 70%)',
                transform: `translateX(${sheenX}%)`,
              }}
            />
          )}
        </div>
        {/* Archival gold corner brackets */}
        <div style={{position: 'absolute', top: -4, left: -4, width: 28, height: 28, borderTop: `5px solid ${PAL.gold}`, borderLeft: `5px solid ${PAL.gold}`, borderTopLeftRadius: 6}} />
        <div style={{position: 'absolute', bottom: -4, right: -4, width: 28, height: 28, borderBottom: `5px solid ${PAL.gold}`, borderRight: `5px solid ${PAL.gold}`, borderBottomRightRadius: 6}} />
        {img.label ? (
          <div style={{position: 'absolute', right: 18, bottom: -46, fontFamily: FONT, fontSize: 24, fontWeight: 700, letterSpacing: 1, color: PAL.cream, opacity: 0.9, textShadow: '0 2px 6px rgba(0,0,0,0.9)'}}>
            {img.label}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#15110E'}}>
      <AbsoluteFill style={{transform: `scale(${1.18 + 0.06 * p}) translateX(${dir * interpolate(p, [0, 1], [-24, 24])}px)`}}>
        <Img src={staticFile(img.bg)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </AbsoluteFill>
      {picture}
      {img.layout === 'full' && (
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(15,12,10,0.62) 0%, rgba(15,12,10,0) 26%, rgba(15,12,10,0) 62%, rgba(15,12,10,0.78) 100%)'}} />
      )}
      {/* Volumetric projector light beam */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(${dir > 0 ? 125 : 235}deg, rgba(255,216,140,${0.12 + flicker}) 0%, rgba(255,186,92,0.04) 40%, rgba(0,0,0,0) 70%)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: leakX - 520,
          top: 260 + 120 * Math.sin(frame / 70 + idx),
          width: 1040,
          height: 1040,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,186,92,0.24) 0%, rgba(255,140,60,0.08) 45%, rgba(0,0,0,0) 70%)',
        }}
      />
      <Dust frame={frame} seed={idx} />
      {flash > 0 && <AbsoluteFill style={{backgroundColor: '#FFE7B0', opacity: flash}} />}
      {fx.length > 0 && <Stage effects={fx} c={{frame, age, dur, p, clauseStarts, fps}} />}
    </AbsoluteFill>
  );
};

/** Soft vignette on every shot (a single gradient layer: cheap on CPU and costs nothing in file size, unlike grain). */
export const FilmFinish: React.FC<{strong?: boolean}> = ({strong}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse 85% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(10,8,6,${strong ? 0.5 : 0.28}) 100%)`, pointerEvents: 'none'}} />
);
