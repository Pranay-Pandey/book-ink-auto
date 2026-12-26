import React from 'react';
import {AbsoluteFill} from 'remotion';
import {PROP_KINDS, PropView} from './lib/props';
import {ANIMALS, Animal, Person, MOODS} from './lib/characters';
import {FONT} from './lib/pal';

/** Dev-only contact sheets of the scene library (page 0 = props, 1 = animals + moods). */
export const Catalog: React.FC<{page: number}> = ({page}) => {
  const items: {name: string; el: React.ReactNode}[] =
    page === 0
      ? PROP_KINDS.map((k) => ({name: k, el: <PropView kind={k} frame={30} p={0.6} label={k === 'sign' || k === 'newspaper' ? 'HELLO' : undefined} />}))
      : [
          ...ANIMALS.map((k) => ({name: k, el: <Animal frame={30} kind={k} />})),
          ...MOODS.map((m, i) => ({name: m, el: <Person frame={30} mood={m} seed={i} look={{hat: ['flat', 'top', 'crown', 'turban', 'military', 'cowboy', 'helmet', 'chef', 'tricorn', 'bonnet', 'hood', 'bowler'][i % 12], body: ['coat', 'suit', 'uniform', 'robe', 'dress'][i % 5], skin: ['light', 'medium', 'tan', 'dark'][i % 4], facial: i % 3 === 0 ? 'beard' : 'none'}} />})),
        ];
  const cols = 6;
  const cw = 1080 / cols;
  const rows = Math.ceil(items.length / cols);
  const ch = 1920 / rows;
  return (
    <AbsoluteFill style={{backgroundColor: '#E9E2D0'}}>
      {items.map((it, i) => (
        <div key={i} style={{position: 'absolute', left: (i % cols) * cw, top: Math.floor(i / cols) * ch, width: cw, height: ch, border: '1px solid #bbb', overflow: 'hidden'}}>
          <div style={{position: 'absolute', left: cw / 2, top: ch - 30, transform: `translate(-50%, -100%) scale(${Math.min(cw / 700, (ch - 40) / 760)})`, transformOrigin: '50% 100%'}}>{it.el}</div>
          <div style={{position: 'absolute', bottom: 4, width: '100%', textAlign: 'center', fontFamily: FONT, fontSize: 20, fontWeight: 900}}>{it.name}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};
