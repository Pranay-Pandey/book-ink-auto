import React from 'react';
import {interpolate, spring} from 'remotion';
import {Animal, Person} from './characters';
import {Effect, EffectSpec} from './effects';
import {PropView} from './props';
import {Anim, av, clamp01} from './pal';
import type {ActorSpec, Depth, PropSpec, Slot} from './types';

const SLOTS: Record<Slot, number> = {
  'far-left': 150,
  left: 280,
  'center-left': 410,
  center: 540,
  'center-right': 670,
  right: 800,
  'far-right': 930,
};
const DEPTH: Record<Depth, {feet: number; scale: number; z: number}> = {
  back: {feet: 1300, scale: 0.58, z: 0},
  mid: {feet: 1440, scale: 0.86, z: 1},
  front: {feet: 1600, scale: 1.12, z: 2},
};

const xOf = (x: Anim | Slot | undefined, p: number): number => {
  if (typeof x === 'string') return SLOTS[x as Slot] ?? 540;
  return av(x as Anim | undefined, p, 540);
};

export type StageCtx = {frame: number; age: number; dur: number; p: number; clauseStarts: number[]; fps: number};

const visibleWindow = (it: {clause?: number; until?: number}, c: StageCtx): {age: number; remaining: number} | null => {
  const start = it.clause !== undefined && c.clauseStarts[it.clause] !== undefined ? c.clauseStarts[it.clause] : 0;
  const end = it.until !== undefined && c.clauseStarts[it.until] !== undefined ? c.clauseStarts[it.until] : Infinity;
  if (c.age < start || c.age >= end) return null;
  return {age: c.age - start, remaining: end - c.age};
};

const Placed: React.FC<{it: ActorSpec | PropSpec; c: StageCtx; shadow?: boolean; children: React.ReactNode}> = ({it, c, shadow = true, children}) => {
  const win = visibleWindow(it, c);
  if (win === null) return null;
  const a = win.age;
  const d = DEPTH[(it.depth ?? 'front') as Depth] ?? DEPTH.front;
  const s = d.scale * (it.size ?? 1);
  let x = xOf(it.x, c.p);
  const liftVal = av(it.lift, c.p, 0);
  const hover = liftVal > 20 ? Math.sin(c.frame * 0.14 + x * 0.01) * 7 : 0;
  let y = d.feet - liftVal + hover;
  let sx = s;
  let sy = s;
  const enter = it.enter ?? 'pop';
  if (enter === 'pop') {
    const sp = spring({frame: a, fps: c.fps, config: {damping: 11, stiffness: 185}});
    const squash = a < 14 ? 1 + 0.08 * Math.sin((a / 14) * Math.PI * 2) * (1 - a / 14) : 1;
    sx = s * sp * squash;
    sy = s * sp / squash;
  }
  if (enter === 'left') x = interpolate(a, [0, 16], [-400, x], {extrapolateRight: 'clamp'});
  if (enter === 'right') x = interpolate(a, [0, 16], [1480, x], {extrapolateRight: 'clamp'});
  if (enter === 'drop') {
    const sp = spring({frame: a, fps: c.fps, config: {damping: 9, stiffness: 125}});
    y = interpolate(sp, [0, 1], [y - 900, y]);
    const impact = a >= 10 && a < 20 ? 1 + 0.1 * Math.sin(((a - 10) / 10) * Math.PI) : 1;
    sx = s * impact;
    sy = s / impact;
  }
  const exitOp = win.remaining < 5 ? clamp01(win.remaining / 5) : 1;
  const shadowScale = clamp01(1 - liftVal / 600) * Math.min(1, sx / Math.max(0.01, s));
  return (
    <>
      {shadow && shadowScale > 0.05 && (
        <div
          style={{
            position: 'absolute',
            left: x,
            top: d.feet + 8,
            width: 150 * s * shadowScale,
            height: 28 * s * shadowScale,
            borderRadius: '50%',
            background: 'radial-gradient(ellipse, rgba(14,12,18,0.42) 0%, rgba(14,12,18,0) 72%)',
            transform: 'translate(-50%, -50%)',
            opacity: exitOp,
            pointerEvents: 'none',
          }}
        />
      )}
      <div style={{position: 'absolute', left: x, top: y, opacity: exitOp, transform: `translate(-50%, -100%) scale(${sx}, ${sy})`, transformOrigin: '50% 100%'}}>{children}</div>
    </>
  );
};

export const Stage: React.FC<{actors?: ActorSpec[]; props?: PropSpec[]; effects?: (EffectSpec & {clause?: number})[]; c: StageCtx}> = ({actors = [], props = [], effects = [], c}) => {
  type Item = {z: number; key: string; node: React.ReactNode};
  const items: Item[] = [];
  props.forEach((pr, i) => {
    const d = DEPTH[(pr.depth ?? 'mid') as Depth] ?? DEPTH.mid;
    items.push({
      z: d.z * 10 + 0,
      key: `p${i}`,
      node: (
        <Placed key={`p${i}`} it={{depth: 'mid', ...pr}} c={c}>
          <div style={{transform: pr.flip ? 'scaleX(-1)' : undefined}}>
            <PropView kind={pr.kind} frame={c.frame} p={c.p} state={pr.state} label={pr.label} color={pr.color} color2={pr.color2} seed={i} />
          </div>
        </Placed>
      ),
    });
  });
  actors.forEach((ac, i) => {
    const d = DEPTH[(ac.depth ?? 'front') as Depth] ?? DEPTH.front;
    items.push({
      z: d.z * 10 + 5,
      key: `a${i}`,
      node: (
        <Placed key={`a${i}`} it={ac} c={c}>
          {ac.type === 'animal' ? (
            <Animal frame={c.frame} kind={ac.kind} mood={ac.mood} color={ac.color} flip={ac.flip} seed={i} />
          ) : (
            <Person frame={c.frame} mood={ac.mood} look={ac.look} flip={ac.flip} seed={i} />
          )}
        </Placed>
      ),
    });
  });
  effects.forEach((e, i) => {
    const win = visibleWindow(e, c);
    if (win === null) return;
    const a = win.age;
    const start = c.age - a;
    const p = clamp01(a / Math.max(1, c.dur - start));
    items.push({z: 15, key: `e${i}`, node: <Effect key={`e${i}`} frame={c.frame} age={a} dur={c.dur - start} p={p} e={e} />});
  });
  items.sort((a, b) => a.z - b.z);
  return <>{items.map((it) => it.node)}</>;
};
