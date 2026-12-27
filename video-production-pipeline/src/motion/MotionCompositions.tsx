import React from 'react';
import {AbsoluteFill, Composition, Folder, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {CANVAS, E, font, openingInk, palette, sp, type} from '../kit';
import {ContactTrace} from './ContactTrace';
import {EvidenceDock} from './EvidenceDock';
import {MetricTurn} from './MetricTurn';
import {SourceFocus} from './SourceFocus';
import studies from './catalog.json';

const animate = (frame: number, start: number, end: number) => interpolate(frame, [start, end], [0, 1], {
  easing: E.inOut, extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
});

function Stage({title, children}: {title: string; children: React.ReactNode}) {
  return <AbsoluteFill style={{background: palette.paperWarm, color: palette.inkDark, fontFamily: `${font.pingFang}, sans-serif`,
    justifyContent: 'center', padding: sp(15), boxSizing: 'border-box'}}>
    <div style={{fontSize: type.m, marginBottom: sp(5)}}>{title}</div>
    {children}
  </AbsoluteFill>;
}

function PenStudy() {
  const frame = useCurrentFrame();
  return <Stage title="接触后生成路径">
    <svg viewBox="0 0 1440 420" width="100%" aria-hidden="true">
      <ContactTrace points={[[180, 310], [460, 310], [460, 204], [840, 204], [840, 104], [1170, 104]]}
        progress={animate(frame, 19, 100)} weight={8}
        tip={frame < 113 ? <circle cy={-48 * (1 - animate(frame, 0, 18))} r="14" fill={palette.inkDark} /> : null} />
    </svg>
  </Stage>;
}

function EvidenceStudy() {
  const frame = useCurrentFrame();
  return <Stage title="本机核对结果">
    <div style={{width: '82%'}}>
      <SourceFocus src={staticFile('episodes/harness2/fred-full/native-verify.mp4')} startFrame={16} holdFrame={74} reveal={animate(frame, 18, 48)}
        crop={{sourceWidth: 1060, sourceHeight: 168, left: 14, top: 109, width: 567, height: 55}} />
    </div>
  </Stage>;
}

function MetricStudy() {
  const frame = useCurrentFrame();
  return <Stage title="同一位置的两个实测值">
    <div style={{fontSize: type.huge, letterSpacing: '-.06em', fontVariantNumeric: 'tabular-nums'}}>
      <MetricTurn before="35.50" after="20.25" progress={animate(frame, 23, 72)} />
    </div>
  </Stage>;
}

const dockDefaults = {
  operands: ['第一份账归档', '第二题试改输入'] as [string, string],
  finding: '文件一致',
  object: 'EXPERIENCE.md',
  showRecording: true,
  anchor: 'right' as 'left' | 'right',
};

function DockStudy({operands, finding, object, showRecording, anchor}: typeof dockDefaults) {
  const frame = useCurrentFrame();
  const arrival = animate(frame, 6, 46);
  const reveal = animate(frame, 52, 79);
  const slot = <div style={{width: sp(55), padding: sp(4), background: palette.paper, color: openingInk.blueDeep,
    border: `1px solid ${palette.hairlineDark}`, boxShadow: openingInk.shadow, fontSize: type.body}}>
    <div style={{fontSize: type.small, marginBottom: sp(2)}}>{operands[1]}</div>
    <div style={{padding: sp(2), border: `1px solid ${palette.hairlineDark}`, overflow: 'hidden'}}>
      <div style={{background: palette.note, color: palette.noteInk, padding: sp(1),
        transform: `translateY(${(1 - arrival) * -sp(9)}px)`, opacity: arrival}}>{object}</div>
    </div>
  </div>;

  return <Stage title={showRecording ? '回执在物件入位后展开' : '布局试例 · 回执换向'}>
    <div style={{display: 'flex', flexDirection: anchor === 'right' ? 'row' : 'row-reverse', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{width: sp(91)}}>
        <EvidenceDock operands={operands} finding={finding} anchor={anchor} progress={reveal}
          evidence={showRecording ? <SourceFocus src={staticFile('episodes/harness2/fred-full/native-verify.mp4')}
            crop={{sourceWidth: 1060, sourceHeight: 168, left: 14, top: 109, width: 559, height: 55}}
            startFrame={57} holdFrame={0} reveal={1} /> : undefined} />
      </div>
      {slot}
    </div>
  </Stage>;
}

const previews: Record<string, React.ComponentType> = {
  MotionContactTrace: PenStudy,
  MotionSourceFocus: EvidenceStudy,
  MotionMetricTurn: MetricStudy,
};
const format = {width: CANVAS.w, height: CANVAS.h, fps: 30, durationInFrames: 150};

export function MotionCompositions() {
  return <Folder name="MotionStudies">
    {studies.map(({id}) => id === 'MotionEvidenceDock' ?
      <Composition key={id} id={id} component={DockStudy} defaultProps={dockDefaults} {...format} /> :
      <Composition key={id} id={id} component={previews[id]} {...format} />)}
  </Folder>;
}
