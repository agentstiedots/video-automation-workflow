import React, { type CSSProperties } from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { font, fred, openingInk, sp, type } from '../kit';
import { arrive, progress, softEdge, travel } from './choreography';
import { HarnessCut } from './HarnessCut';
import { HarnessPaperBench } from './HarnessPaperBench';

const folder = 'episodes/harness2/fred-full/';
const src = (file: string) => staticFile(folder + file);
const rect = (x: number, y: number, w: number, h: number): CSSProperties => ({
  position: 'absolute', left: x + '%', top: y + '%', width: w + '%', height: h + '%',
});
const baseText: CSSProperties = { fontFamily: font.sans, lineHeight: 1.12, fontWeight: 850 };
const book = { ...baseText, fontSize: type.body };

const Image: React.FC<{ file: string; style?: CSSProperties }> = ({ file, style }) => (
  <Img src={src(file)} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', ...style }} />
);

const Contract: React.FC<{ at: number; hideHoldout?: boolean; cleanDateTransition?: boolean }> = ({ at, hideHoldout, cleanDateTransition }) => {
  const answer = travel(progress(at, 3.0667, .42));
  const next = travel(progress(at, 6.1667, .52));
  const clauseOut = cleanDateTransition ? travel(progress(at, 3.0667, .17)) : answer;
  const dateIn = cleanDateTransition ? arrive(progress(at, 3.245, .25)) : answer;
  const correction = travel(progress(at, 4.96, .52));
  const strike = travel(progress(at, 4.72, .36));
  const stroke = travel(progress(at, 1.89, .62));
  const titleOpacity = [1 - answer, answer - next, next];
  return (
    <AbsoluteFill style={{ background: openingInk.blueDeep, color: fred.canvas, ...baseText, overflow: 'hidden' }}>
      <Image file="opening-desk.png" style={{ objectFit: 'cover' }} />
      <AbsoluteFill style={{ background: `linear-gradient(90deg, ${openingInk.blueDeep}B3 0%, transparent 54%)` }} />
      <div style={{ ...rect(6, 20, 39, 31), overflow: 'visible' }}>
        {['合成合同 · 第十一条', 'DeepSeek · 合同实验', '换一份合同 · 第八条'].map((label, i) => (
          <div key={label} style={{ position: 'absolute', ...book, color: openingInk.yellow, opacity: titleOpacity[i],
            transform: `translateY(${(1 - titleOpacity[i]) * sp(1)}px)` }}>{label}</div>
        ))}
        <div style={{ position: 'absolute', top: '42%', fontSize: type.xl, opacity: 1 - clauseOut,
          transform: `translateY(${-answer * sp(3)}px)`, whiteSpace: 'nowrap' }}>自动顺延</div>
        <div style={{ position: 'absolute', top: '40%', fontSize: type.xl, fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-.045em', opacity: dateIn - next, transform: `translateY(${(1 - answer - next) * sp(2.5)}px)`, whiteSpace: 'nowrap' }}>
          2027-01-01
          <div style={{ position: 'absolute', top: '56%', left: 0, width: strike * 100 + '%',
            height: sp(1), background: openingInk.red, transform: 'rotate(-5deg)', transformOrigin: 'left' }} />
          <div style={{ ...book, color: openingInk.yellow, marginTop: sp(2), opacity: correction }}>复测：未明确日期</div>
        </div>
        <div style={{ position: 'absolute', top: '42%', fontSize: type.xl, opacity: next,
          transform: `translateY(${(1 - next) * sp(2)}px)`, whiteSpace: 'nowrap' }}>换一份合同</div>
      </div>
      <div style={{ ...rect(42, 26, 54, 19), color: fred.ink, transform: 'rotate(-4deg)',
        transformOrigin: 'left center' }}>
        <div style={{ position: 'absolute', width: '100%', opacity: 1 - answer, top: sp(1),
          boxShadow: openingInk.shadow, background: openingInk.paper }}>
          <Image file="opening-clause-strip.png" />
          <div style={{ ...rect(44.1, 65, 15.2 * stroke, 5), background: openingInk.blue }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, opacity: answer - next, transform: `translateY(${(1 - answer) * sp(3)}px) scale(${1 + .045 * answer})`, transformOrigin: 'left center' }}>
          <div style={{ position: 'relative', boxShadow: openingInk.shadow, background: openingInk.paper }}>
            <Image file="opening-guessed-strip.png" />
            <Image file="opening-corrected-strip.png"
              style={{ position: 'absolute', inset: 0, maskImage: softEdge(correction) }} />
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, opacity: next, transform: `translateY(${(1 - next) * sp(3)}px)` }}>
          {!hideHoldout && <Image file="contract-holdout.png" style={{ height: 'auto', boxShadow: openingInk.shadow }} />}
        </div>
      </div>
    </AbsoluteFill>
  );
};

type Point = [number, number];

const Trace: React.FC<{ route: Point[]; amount: number }> = ({ route, amount }) => {
  if (amount <= 0) return null;
  const lengths = route.slice(1).map(([x, y], i) => Math.hypot(x - route[i][0], y - route[i][1]));
  let remaining = amount * lengths.reduce((sum, length) => sum + length, 0);
  const visible = [route[0]];
  for (const [i, length] of lengths.entries()) {
    const [x, y] = route[i], [endX, endY] = route[i + 1];
    const fraction = Math.min(1, remaining / length);
    visible.push([x + (endX - x) * fraction, y + (endY - y) * fraction]);
    remaining -= length;
    if (remaining <= 0) break;
  }
  return <polyline points={visible.map(point => point.join(',')).join(' ')}
    strokeWidth={sp(.55)} vectorEffect="non-scaling-stroke" />;
};

const Paper: React.FC<{ at: number }> = ({ at }) => {
  const enter = arrive(progress(at, 8.9, .56));
  const change = travel(progress(at, 11.8667, .40));
  const first = travel(progress(at, 12.02, .80));
  const reflect = travel(progress(at, 13.40, .56));
  const back = travel(progress(at, 13.93, .66));
  return (
    <AbsoluteFill style={{ background: openingInk.paper, color: openingInk.blue, ...baseText, overflow: 'hidden' }}>
      <div style={{ ...rect(5.7, 5.5, 60, 18), fontSize: type.xl, letterSpacing: '-.06em' }}>Harness²</div>
      <div style={{ ...rect(68, 12, 26, 7), ...book, textAlign: 'right', color: openingInk.muted }}>论文原图</div>
      <div style={{ ...rect(5.7, 22, 88.6, 61), transform: `translateY(${(1 - enter) * sp(7)}px)` }}>
        <Image file="paper-components.png" style={{ position: 'absolute', opacity: 1 - change }} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden
          style={{ ...rect(0, 3.5, 100, 92), opacity: 1 - change }}>
          <rect x="37.5" y="20" width="21" height="52" rx="2" fill="none" stroke={openingInk.blue}
            strokeWidth={sp(.5)} vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray={1}
            strokeDashoffset={1 - travel(progress(at, 9.63, .85))} opacity=".86" />
        </svg>
        <div style={{ ...rect(0, 8.4, 100, 83.2), maskImage: softEdge(change), background: openingInk.paper }}>
          <Image file="paper-pipeline.png" style={{ objectFit: 'fill' }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden style={rect(0, 0, 100, 100)}>
            <rect x="4.6" y="29" width="66" height="51" rx="2" fill={openingInk.blue} opacity={.10 * first * (1 - reflect)} />
            <rect x="74.4" y="22.5" width="21" height="63" rx="2.2" fill={openingInk.blue} opacity={.11 * reflect} />
            <g fill="none" stroke={openingInk.blue} strokeLinecap="round" strokeLinejoin="round">
              <Trace route={[[18.4,56],[20.3,56]]} amount={Math.min(1, first * 3)} />
              <Trace route={[[32.2,56],[34,54],[34,47],[36.6,44.3]]} amount={Math.min(1, Math.max(0, first * 3 - 1))} />
              <Trace route={[[55.8,44.3],[57.3,47],[57.7,54],[58.9,57.3]]} amount={Math.max(0, first * 3 - 2)} />
              <Trace route={[[71.4,56],[75.7,56]]} amount={reflect} />
              <Trace route={[[84.6,80],[84.6,92],[54,92]]} amount={Math.min(1, back * 2)} />
              <Trace route={[[45.9,92],[10.5,92],[10.5,84]]} amount={Math.max(0, back * 2 - 1)} />
            </g>
          </svg>
        </div>
      </div>
      <div style={{ ...rect(5.7, 80.3, 86, 7), ...book }}>
        <span style={{ opacity: 1 - change, position: 'absolute' }}>看模型周围的配置与工具</span>
        <span style={{ opacity: change * (1 - reflect), position: 'absolute' }}>本题试改</span>
        <span style={{ opacity: reflect, position: 'absolute' }}>留下经验，传给下一题</span>
      </div>
    </AbsoluteFill>
  );
};

export const HarnessOpening: React.FC<{ at: number; paperBench?: boolean; cutHandoff?: boolean; cleanDateTransition?: boolean }> = ({ at, paperBench, cutHandoff, cleanDateTransition }) => {
  if (paperBench) return <HarnessPaperBench at={at} previous={cutHandoff
    ? <HarnessCut scene="next" time={2.7333} hideEvidence />
    : <Contract at={8.9} hideHoldout />} />;
  return at < 8.9 ? <Contract at={at} cleanDateTransition={cleanDateTransition} /> : <Paper at={at} />;
};
