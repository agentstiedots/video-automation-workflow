import React from 'react';
import {Freeze, OffthreadVideo, useCurrentFrame} from 'remotion';

export type VideoCrop = {
  sourceWidth: number;
  sourceHeight: number;
  left: number;
  top: number;
  width: number;
  height: number;
};

type Props = {
  src: string;
  crop: VideoCrop;
  reveal: number;
  startFrame: number;
  holdFrame: number;
};

/** Reframes the original pixels and holds the result in the same coordinate system. */
export function SourceFocus({src, crop, reveal, startFrame, holdFrame}: Props) {
  const frame = useCurrentFrame();
  return <div style={{position: 'relative', width: '100%', aspectRatio: `${crop.width}/${crop.height}`, overflow: 'hidden',
    clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)`}}>
    <Freeze frame={Math.min(frame, holdFrame)}>
      <OffthreadVideo src={src} trimBefore={startFrame} muted style={{position: 'absolute', height: `${crop.sourceHeight / crop.height * 100}%`,
        left: `${-crop.left / crop.width * 100}%`, top: `${-crop.top / crop.height * 100}%`,
        width: `${crop.sourceWidth / crop.width * 100}%`}} />
    </Freeze>
  </div>;
}
