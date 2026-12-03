import React from 'react';
import { Composition, Still } from 'remotion';
import { Cover } from './Cover';
import { CLIP_END, CLIP_START } from './data';
import { Drown } from './Drown';
import { FPS, H, W } from './theme';

export const Root: React.FC = () => (
  <>
    <Composition id="Drown" component={Drown} durationInFrames={Math.round((CLIP_END - CLIP_START) * FPS)} fps={FPS} width={W} height={H} />
    <Still id="Cover" component={Cover} width={W} height={H} />
  </>
);
