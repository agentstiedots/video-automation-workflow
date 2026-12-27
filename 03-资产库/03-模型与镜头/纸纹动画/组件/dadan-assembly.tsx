import React from 'react';
import {AbsoluteFill, Audio, Composition, OffthreadVideo, registerRoot, staticFile} from 'remotion';

function BenchPreview() {
  return (
    <AbsoluteFill>
      <OffthreadVideo src={staticFile('picture.mp4')} muted />
      <Audio src={staticFile('foley.wav')} />
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="DadanBookbinding" component={BenchPreview} width={1920}
    height={1080} fps={24} durationInFrames={312} />;
}

registerRoot(Root);
