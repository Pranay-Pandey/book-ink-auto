import React from 'react';
import {Composition} from 'remotion';
import {Episode} from './Episode';
import {Cover} from './Cover';
import {Catalog} from './Catalog';
import {TOTAL_FRAMES} from './generated/episode';

export const Root: React.FC = () => (
  <>
    <Composition id="Video" component={Episode} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="Catalog" component={Catalog} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{page: 0}} />
  </>
);
