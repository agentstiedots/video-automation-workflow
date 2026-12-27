import React, { type CSSProperties, type ReactNode } from 'react';
import { AbsoluteFill, Freeze, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, font, fred, palette, sp, type } from '../kit';
import templates from './templates.json';
import { arrive, progress, softEdge, travel } from './choreography';
import { HarnessOpening } from './HarnessOpening';
import { HarnessRework } from './HarnessRework';
import { HarnessCut, type HarnessCutScene } from './HarnessCut';
import { HarnessContractSequence, type ContractScene } from './HarnessContractSequence';
import { HarnessPaperBench } from './HarnessPaperBench';
import { HarnessEvidence, type EvidenceScene } from './HarnessEvidence';

export const FRED_TEMPLATES = templates;
export type FredSpec = (typeof templates)[number];

type Target = { x: number; y: number; w: number; h: number };
type Item = { label: string; caption?: string; value?: number; at?: number };
export type FredProps = {
  src?: string;
  assets?: string[];
  title?: string;
  caption?: string;
  items?: Item[];
  target?: Target;
  targets?: Target[];
  /** 画布上的原图摆放区域，使用百分比，便于保持论文原图宽高。 */
  picture?: Target;
  /** 沿原图连接线的百分比坐标，按对应 items[].at 起笔。 */
  traces?: Array<Array<[number, number]>>;
  /** 素材中的开播时间（秒） */
  startFrom?: number;
  /** 本镜局部动作起点（秒） */
  cue?: number;
  segmentDuration?: number;
  /** 分角色缓动，由 Remotion 帧时钟驱动。 */
  choreography?: 'stageshow';
  /** 本期连续开场的全片起点，供同一证据跨镜留位。 */
  harnessOpeningAt?: number;
  harnessPaperBench?: boolean;
  harnessCut?: HarnessCutScene;
  harnessRework?: { shot: number; start: number };
  harnessLedgerAt?: number;
  harnessContract?: ContractScene;
  harnessContractRefined?: boolean;
  harnessCutHandoff?: boolean;
  harnessEvidence?: EvidenceScene | 'recall';
  harnessEvidenceAt?: number;
  cleanDateTransition?: boolean;
  largeRuleText?: boolean;
};

type View = FredProps & {
  mode: string;
  t: number;
  duration: number;
  items: Item[];
  assets: string[];
  target: Target;
  targets: Target[];
  p: number;
  active: number;
  phase: (at: number, length: number, kind?: 'travel' | 'arrive') => number;
  weight: (index: number) => number;
};

const fit: CSSProperties = { width: '100%', height: '100%', display: 'block', objectFit: 'contain' };
const inside = (left: number, top: number, width: number, height: number): CSSProperties => ({
  position: 'absolute', left: left + '%', top: top + '%', width: width + '%', height: height + '%',
});
const short = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => E.out(short(x));
const appear = (p: number): CSSProperties => ({ opacity: p, transform: `translateY(${sp(2) * (1 - p)}px)` });
const stage = `linear-gradient(145deg, ${fred.canvas}, ${fred.stage} 66%, ${fred.stageEdge})`;
const panel: CSSProperties = { background: fred.canvas, boxShadow: fred.cardShadow, borderRadius: sp(2), overflow: 'hidden' };
const guide = `2px solid ${fred.purple}`;
const isVideo = (src: string) => /\.(mp4|mov|webm)(\?|$)/i.test(src);
const imagePath = (src: string) => staticFile(src);

const Media: React.FC<{ src?: string; startFrom?: number; style?: CSSProperties }> = ({ src, startFrom = 0, style }) => {
  const { fps } = useVideoConfig();
  if (!src) return null;
  const video = isVideo(src);
  const from = Math.round(startFrom * fps);
  return video
    ? <OffthreadVideo src={imagePath(src)} muted trimBefore={from} style={{ ...fit, ...style }} />
    : <Img src={imagePath(src)} style={{ ...fit, ...style }} />;
};

const Plane: React.FC<{
  src?: string; box: [number, number, number, number]; style?: CSSProperties; mediaStyle?: CSSProperties;
  startFrom?: number; children?: ReactNode;
}> = ({ src, box, style, mediaStyle, startFrom, children }) => (
  <div style={{ ...inside(...box), ...panel, ...style }}>
    <Media src={src} startFrom={startFrom} style={mediaStyle} />
    {children}
  </div>
);

const Micro: React.FC<{ children?: ReactNode; style?: CSSProperties }> = ({ children, style }) =>
  children ? <div style={{ fontSize: type.small, fontWeight: 650, color: fred.gray, ...style }}>{children}</div> : null;

const Head: React.FC<{ text?: string; detail?: string; style?: CSSProperties }> = ({ text, detail, style }) => (
  <div style={style}>
    {text && <div style={{ fontSize: type.m, fontWeight: 850, lineHeight: 1.12, letterSpacing: '-0.035em' }}>{text}</div>}
    <Micro style={{ marginTop: text ? sp(1.5) : 0 }}>{detail}</Micro>
  </div>
);

const Tag: React.FC<{ children?: ReactNode; active?: boolean; style?: CSSProperties }> = ({ children, active, style }) =>
  children ? <div style={{
    display: 'inline-flex', background: active ? fred.purple : fred.ink, color: fred.canvas, fontWeight: 750,
    fontSize: type.small, borderRadius: sp(4), padding: `${sp(1)}px ${sp(2)}px`, whiteSpace: 'nowrap', ...style,
  }}>{children}</div> : null;

const Crop: React.FC<{ src?: string; target: Target; startFrom?: number }> = ({ src, target, startFrom }) => (
  <Media src={src} startFrom={startFrom} style={{
    position: 'absolute', width: 10000 / target.w + '%', height: 10000 / target.h + '%',
    left: -100 * target.x / target.w + '%', top: -100 * target.y / target.h + '%', objectFit: 'fill',
  }} />
);

const Mark: React.FC<{ target: Target; mode: string; p: number; text?: string; gradual?: boolean }> = ({ target, mode, p, text, gradual }) => {
  const box = inside(target.x, target.y, target.w, target.h);
  if (mode === 'underline') {
    return <div style={{ ...box, top: target.y + target.h + '%', width: target.w * p + '%', height: sp(.65), background: fred.purple }} />;
  }
  if (mode === 'halo') {
    return <div style={{ ...box, border: guide, borderRadius: '50%', transform: `scale(${.65 + p * .7})`, opacity: 1 - p * .42 }} />;
  }
  if (mode === 'pointer' || mode === 'pin') {
    return <div style={{ ...inside(target.x, target.y + target.h / 2, 0, 0), opacity: gradual ? p : .4 + p * .6 }}>
      <div style={{ width: sp(1.5), height: sp(1.5), background: fred.purple, borderRadius: '50%', boxShadow: fred.cardShadow }} />
      <div style={{ height: sp(.35), width: sp(5) * p, background: fred.purple, position: 'absolute', top: sp(.6) }} />
      <Tag style={{ position: 'absolute', left: sp(5), top: -sp(2.4) }} active>{text}</Tag>
    </div>;
  }
  if (mode === 'mask') {
    return <div style={{ ...box, boxShadow: `0 0 0 2000px ${palette.inkDarkMuted}`, width: Math.max(.2, target.w * p) + '%' }} />;
  }
  return <div style={{
    ...box, border: guide, borderRadius: sp(.5), opacity: gradual ? p : .25 + p * .75,
    borderTop: mode === 'bracket' ? 'none' : guide, borderBottom: mode === 'bracket' ? 'none' : guide,
    background: mode === 'menu' || mode === 'highlight' ? palette.accentDim : undefined,
    boxShadow: mode === 'spotlight' ? `0 0 0 2000px ${palette.inkDarkMuted}` : undefined,
  }} />;
};

const Rail: React.FC<{ items: Item[]; active: number; style?: CSSProperties; horizontal?: boolean;
  weight?: View['weight'] }> = ({ items, active, style, horizontal, weight }) => (
  <div style={{ display: 'flex', flexDirection: horizontal ? 'row' : 'column', gap: sp(horizontal ? 3 : 2), ...style }}>
    {items.map((item, i) => <div key={i} style={{
      position: 'relative', flex: horizontal ? 1 : undefined, padding: `${sp(1.5)}px ${sp(2)}px`,
      borderLeft: horizontal ? undefined : (!weight && i === active ? guide : `2px solid ${palette.hairlineDark}`),
      borderTop: horizontal ? (!weight && i === active ? guide : `2px solid ${palette.hairlineDark}`) : undefined,
      background: !weight && i === active ? palette.accentDim : undefined,
      color: weight || i === active ? fred.ink : fred.gray,
      borderRadius: sp(.75), fontSize: type.body, fontWeight: weight || i === active ? 780 : 600,
    }}>
      {weight && <div style={{ position: 'absolute', inset: 0, background: palette.accentDim,
        borderLeft: horizontal ? undefined : guide, borderTop: horizontal ? guide : undefined,
        borderRadius: 'inherit', opacity: weight(i) }} />}
      <div style={{ position: 'relative' }}>{item.label}<Micro>{item.caption}</Micro></div>
    </div>)}
  </div>
);

function Capture(v: View) {
  const { mode, src, p, t, items, active, assets, target, title, caption, startFrom } = v;
  if (mode === 'log') return <>
    <Head text={title} detail={caption} style={inside(8, 12, 86, 17)} />
    <Plane src={src} startFrom={startFrom} box={[8, 35, 84, 39]} mediaStyle={{ objectFit: 'contain' }} />
  </>;
  if (mode === 'panorama') return <>
    <Media src={src} startFrom={startFrom} style={{ objectFit: 'cover' }} />
    <Tag style={{ ...inside(5, 7, 0, 0), width: 'max-content', height: 'auto' }}>{title}</Tag>
  </>;
  if (mode === 'device') return <>
    <Plane src={src} startFrom={startFrom} box={[48, 7, 38, 78]} style={{ background: fred.ink }} />
    <Head text={title} detail={caption} style={inside(8, 34, 33, 40)} />
  </>;
  if (mode === 'pane' || mode === 'dual') return <>
    <Plane src={src} startFrom={startFrom} box={[5, 13, 60, 67]}>
      {mode === 'pane' && <Mark target={target} p={p} mode="bracket" />}
    </Plane>
    <Plane src={mode === 'dual' ? assets[0] : undefined} box={[68, 20, 27, 53]} style={{ opacity: .5 + p * .5 }}>
      {mode === 'pane' && src && <Crop src={src} startFrom={startFrom} target={target} />}
    </Plane>
  </>;
  const dock = mode === 'dock';
  const picture = v.picture;
  const box: [number, number, number, number] = picture
    ? [picture.x, picture.y, picture.w, picture.h]
    : dock ? [7, 23, 60, 49] : [7, 19, 86, mode === 'progress' ? 56 : 62];
  return <>
    <Head text={title} style={inside(7, 8, 80, 10)} />
    <Plane src={src} startFrom={startFrom} box={box}>
      {mode === 'review' && <Mark mode="spotlight" target={target} p={p} gradual={!!v.choreography} />}
    </Plane>
    {dock && <Rail items={items} active={active} weight={v.choreography ? v.weight : undefined} style={inside(70, 23, 23, 52)} />}
    {mode === 'progress' && <>
      <div style={{ ...inside(7, 76, 86, 1), background: palette.hairlineDark }}>
        <div style={{ width: short(t / v.duration) * 100 + '%', height: '100%', background: fred.purple }} />
      </div>
      <Rail items={items} active={active} weight={v.choreography ? v.weight : undefined} horizontal style={inside(7, 78, 86, 9)} />
    </>}
    {mode === 'repeat' && <Plane src={assets[0]} box={[64, 53, 30, 30]} style={appear(p)} />}
    {mode === 'review' && <Tag active style={{ position: 'absolute', right: '9%', top: '73%' }}>{caption}</Tag>}
  </>;
}

function Focus(v: View) {
  const { mode, src, targets, target, p, active, title, caption, picture, traces = [], items } = v;
  const staged = Boolean(v.choreography);
  const region = mode === 'stepped' ? targets[Math.min(active, targets.length - 1)] ?? target : target;
  const two = mode === 'lens';
  const box: [number, number, number, number] = picture
    ? [picture.x, picture.y, picture.w, picture.h]
    : two ? [7, 18, 58, 66] : [7, 18, 86, 65];
  return <>
    <Head text={title} style={inside(7, 7, 86, 9)} />
    <Plane src={src} box={box} mediaStyle={{ objectFit: 'fill' }}>
      {mode === 'pin' ? targets.map((r, i) => <Mark key={i} target={r} mode="pin"
        p={staged ? .32 + .68 * v.weight(i) : i === active ? 1 : .25} text={String(i + 1)} />)
        : staged && mode === 'stepped' ? targets.map((r, i) => <Mark key={i} mode="highlight" target={r} gradual
          p={i === targets.length - 1 && active >= targets.length ? 1 : v.weight(i) * (i ? 1 : p)} />)
        : <Mark target={region} mode={two ? 'bracket' : mode === 'stepped' ? (traces.length ? 'highlight' : 'spotlight') : mode}
          gradual={staged} p={p} text={caption} />}
      {traces.length > 0 && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden
        style={{ ...inside(0, 0, 100, 100), pointerEvents: 'none' }}>
        {traces.map((points, i) => <polyline key={i} points={points.map(point => point.join(',')).join(' ')}
          fill="none" stroke={fred.purple} strokeWidth={sp(.6)} opacity={staged ? .55 + .40 * v.weight(i) : i === active ? .95 : .45}
          strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
          pathLength={1} strokeDasharray={1} strokeDashoffset={1 - v.phase((items[i]?.at ?? i * .8) + (staged ? .09 : 0), staged ? .82 : .7, 'travel')} />)}
      </svg>}
    </Plane>
    {mode === 'isolate' && <Plane box={[region.x * .86 + 7, region.y * .65 + 18, region.w * .86, region.h * .65]}
      style={{ ...appear(p), border: guide, transform: `translateY(${-sp(1.5) * p}px)` }}><Crop src={src} target={region} /></Plane>}
    {two && <Plane box={[68, 28, 25, 43]} style={appear(p)}><Crop src={src} target={target} /></Plane>}
    {caption && mode !== 'pointer' && (staged && traces.length > 0
      ? <div style={{ ...inside(7, 81, 86, 6), overflow: 'hidden' }}>
        {items.map((item, i) => <Micro key={i} style={{ position: 'absolute',
          transform: `translateY(${(i < active ? -1 : 1) * (1 - v.weight(i)) * 100}%)`,
          opacity: v.weight(i), whiteSpace: 'nowrap' }}>{item.label}</Micro>)}
      </div> : <Micro style={inside(7, 83, 86, 6)}>{traces.length ? items[active]?.label ?? caption : caption}</Micro>)}
  </>;
}

function Document(v: View) {
  const { mode, src, title, caption, target, p, assets, items, active } = v;
  if (mode === 'lineWalk') return <>
    <Head text={title} style={inside(7, 8, 86, 11)} />
    <div style={{ ...inside(7, 25, 47, 52), ...panel, background: fred.ink, color: fred.canvas, padding: sp(4) }}>
      <Micro style={{ color: fred.grayWeak, fontFamily: font.mono }}>{caption}</Micro>
      <div style={{ display: 'grid', marginTop: sp(3), gap: sp(2) }}>
        {items.map((item, i) => <div key={i} style={{
          ...appear(v.phase(item.at ?? i * .65, v.choreography ? .62 : .32)), lineHeight: 1.55, padding: sp(2),
          borderLeft: i === active ? guide : '2px solid transparent',
          fontSize: v.largeRuleText ? type.body : type.small, fontFamily: font.mono, overflowWrap: 'anywhere',
        }}>{item.caption}</div>)}
      </div>
    </div>
    <div style={{ ...inside(59, 30, 32, 44), display: 'grid', alignContent: 'space-around' }}>
      {items.map((item, i) => <div key={i} style={{
        ...appear(v.phase((item.at ?? i * .65) + (v.choreography ? .10 : 0), v.choreography ? .58 : .32)), display: 'flex', alignItems: 'baseline',
        fontSize: type.s, fontWeight: 820, gap: sp(2), lineHeight: 1.27,
      }}><span style={{ fontSize: type.small, color: fred.purple }}>{i + 1}</span>{item.label}</div>)}
    </div>
  </>;
  if (mode === 'compare') return <>
    <Head text={title} style={inside(8, 8, 84, 10)} />
    {[src, assets[0]].map((asset, i) => <React.Fragment key={i}>
      <Micro style={inside(8, 23 + i * 28, 25, 5)}>{items[i]?.label}</Micro>
      <Plane src={asset} box={[8, 29 + i * 28, 84, 16]} mediaStyle={{ objectFit: 'fill' }}>
        {target && <Mark mode="underline" target={target} p={i === 0 ? p : v.phase(items[i]?.at ?? .45, v.choreography ? .6 : .38, 'travel')} />}
      </Plane>
    </React.Fragment>)}
    <Micro style={inside(8, 78, 84, 7)}>{caption}</Micro>
  </>;
  const side = ['extract', 'bookmark', 'margin'].includes(mode);
  const box: [number, number, number, number] = mode === 'quote' ? [9, 16, 82, 29] : side ? [7, 19, 55, 60] : [7, 19, 86, 60];
  return <>
    <Head text={title} style={inside(7, 7, 86, 9)} />
    <Plane src={src} box={box} mediaStyle={{ objectFit: side ? 'contain' : 'fill' }}>
      {['mask', 'highlight'].includes(mode) && <Mark mode={mode} target={target} p={p} gradual={!!v.choreography} />}
    </Plane>
    {['extract', 'quote', 'fold'].includes(mode) && <div style={{
      ...(mode === 'extract' ? inside(66, 29, 26, 50) : inside(10, mode === 'quote' ? 53 : 42, 80, 26)),
      ...appear(p), boxSizing: 'border-box', ...(mode === 'fold' ? { ...panel, padding: sp(4) } : {}),
      borderLeft: guide, paddingLeft: sp(3), fontWeight: 800, fontSize: type.s,
    }}>{caption}</div>}
    {mode === 'source' && <Micro style={{ ...inside(7, 81, 86, 7), borderTop: guide, paddingTop: sp(1) }}>{caption}</Micro>}
    {mode === 'margin' && <Rail items={items} active={active} weight={v.choreography ? v.weight : undefined} style={inside(65, 22, 28, 57)} />}
    {mode === 'bookmark' && <Tag active style={{ position: 'absolute', left: '60%', top: 22 + active * 10 + '%' }}>{items[active]?.label}</Tag>}
  </>;
}

function Compare(v: View) {
  const { mode, assets, p, active, title, items, t } = v;
  if (v.choreography && (mode === 'swipe' || mode === 'ab')) {
    const amount = mode === 'swipe' ? p : v.phase(items[1]?.at ?? .8, .36, 'travel');
    return <>
      <Plane src={assets[0]} box={[8, 15, 84, 66]} />
      <Plane src={assets[1]} box={[8, 15, 84, 66]} style={{ maskImage: softEdge(amount) }} />
      <Tag style={{ position: 'absolute', bottom: '12%', left: '8%' }}>
        <span style={{ display: 'grid', overflow: 'hidden', whiteSpace: 'nowrap' }}>
          {items.slice(0, 2).map((item, i) => <span key={i} style={{
            gridArea: '1 / 1', transform: `translateY(${(i - amount) * 107}%)`,
            opacity: i ? amount : 1 - amount,
          }}>{item.label}</span>)}
        </span>
      </Tag>
    </>;
  }
  if (mode === 'swipe' || mode === 'ab') return <>
    <Plane src={assets[0]} box={[8, 15, 84, 66]} />
    <Plane src={assets[1]} box={[8, 15, 84, 66]} style={mode === 'swipe'
      ? { clipPath: `inset(0 ${100 - p * 100}% 0 0)` } : { opacity: active % 2 }} />
    {mode === 'swipe' && <div style={{ ...inside(8 + 84 * p, 15, .2, 66), background: fred.purple }} />}
    <Tag style={{ position: 'absolute', bottom: '12%', left: '8%' }}>{items[active]?.label ?? title}</Tag>
  </>;
  const count = mode === 'matrix' ? 4 : mode === 'tri' ? 3 : 2;
  const rects: [number, number, number, number][] = Array.from({ length: count }, (_, i) => {
    if (mode === 'stack') return [11, 19 + 32 * i, 78, 26];
    if (mode === 'matrix') return [7 + i % 2 * 44, 17 + Math.floor(i / 2) * 34, 42, 29];
    if (mode === 'narrow') return i === 0 ? [6, 21, 63, 54] : [73, 15, 21, 67];
    if (mode === 'bigSmall') return i === 0 ? [5, 16, 66, 65] : [74, 40, 21, 34];
    const w = 87 / count;
    return [5 + i * (w + 2), 24, w, 50];
  });
  return <>
    <Head text={title} style={inside(6, 7, 87, 10)} />
    {rects.map((b, i) => <React.Fragment key={i}>
      <Plane src={assets[i]} box={b} style={{
        outline: !v.choreography && ['tri', 'verdict'].includes(mode) && active === i ? guide : undefined,
        ...(mode === 'oneAtTime' ? appear(ease((t - i * .42) / .36)) : {}),
      }}>
        {v.choreography && ['tri', 'verdict'].includes(mode) && <div style={{
          ...inside(0, 0, 100, 100), boxShadow: `inset 0 0 0 ${sp(.4)}px ${fred.purple}`,
          borderRadius: 'inherit', opacity: v.weight(i), pointerEvents: 'none',
        }} />}
      </Plane>
      {items[i] && mode !== 'matrix' && <Tag active={!v.choreography && active === i}
        style={{ position: 'absolute', top: b[1] + b[3] - 2 + '%', left: b[0] + 1 + '%' }}>
        {items[i].label}{items[i].value === undefined ? '' : ' · ' + items[i].value}
      </Tag>}
    </React.Fragment>)}
  </>;
}

const read = (item?: Item) => item?.caption ?? (item?.value === undefined ? item?.label ?? '' : String(item.value));

function Measure(v: View) {
  const { mode, items, assets, src, p, active, title, caption, t, startFrom } = v;
  const vals = items.map(i => i.value ?? 0);
  const total = vals.reduce((sum, n) => sum + Math.max(n, 0), 0);
  const max = Math.max(1, ...vals.map(Math.abs));
  const selected = items[Math.min(active, items.length - 1)];
  if (mode === 'hero' || mode === 'ticker' || mode === 'ratio' || mode === 'delta') {
    const numerator = vals[0] ?? 0;
    const denominator = vals[1] ?? 0;
    const ratio = denominator ? numerator / denominator : 0;
    const value = mode === 'ratio' ? `${numerator} / ${denominator}`
      : mode === 'delta' ? `${numerator} → ${denominator}` : read(mode === 'ticker' ? selected : items[0]);
    const explanation = mode === 'ratio' ? (denominator ? (ratio * 100).toFixed(1) + '%' : '—')
      : mode === 'delta' ? `差额 ${Number((denominator - numerator).toFixed(4))}` : caption ?? selected?.label;
    return <>
      <Head text={title} style={inside(7, 10, 85, 13)} />
      <div style={{ ...inside(7, 25, mode === 'hero' ? 36 : 85, 28), display: 'flex', alignItems: 'end', ...appear(v.choreography ? v.phase((v.cue ?? .12) + .08, .72) : .3 + p * .7),
        fontSize: mode === 'hero' ? type.xl : type.huge, lineHeight: 1, color: fred.purple,
        fontWeight: 860, letterSpacing: '-0.045em', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <Micro style={inside(7, 57, mode === 'hero' ? 35 : 83, 15)}>{explanation}</Micro>
      {mode === 'hero' && <Plane src={src} startFrom={startFrom} box={[44, 30, 49, 31]} />}
      {mode === 'ratio' && <div style={{ ...inside(7, 72, 72, 2), background: palette.hairlineDark }}>
        <div style={{ width: short(ratio) * p * 100 + '%', height: '100%', background: fred.purple }} />
      </div>}
      {mode === 'delta' && <div style={{ ...inside(7, 71, 72, 2), borderTop: guide, width: 72 * p + '%' }} />}
    </>;
  }
  if (mode === 'trend' || mode === 'waterfall' || mode === 'vertical') {
    const sums = vals.map((_, i) => vals.slice(0, i + 1).reduce((a, b) => a + b, 0));
    const series = mode === 'waterfall' ? sums : vals;
    const top = Math.max(1, ...series);
    const bottom = Math.min(0, ...series);
    const y = (n: number) => 410 - (n - bottom) / (top - bottom) * 380;
    const x = (i: number) => 100 + (i + .5) * 1020 / Math.max(1, items.length);
    return <>
      <Head text={title} detail={caption} style={inside(8, 8, 84, 14)} />
      <svg viewBox="0 0 1200 480" style={inside(7, 22, 86, 61)}>
        <line x1={90} x2={1130} y1={y(0)} y2={y(0)} stroke={palette.hairlineDark} strokeWidth={3} />
        {mode === 'trend' && <polyline points={series.map((n, i) => `${x(i)},${y(n)}`).join(' ')} fill="none"
          stroke={fred.purple} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />}
        {series.map((n, i) => {
          const base = mode === 'waterfall' ? series[i - 1] ?? 0 : 0;
          const from = y(base), to = y(base + (n - base) * ease((t - i * .12) / .44));
          return <g key={i}>
            {mode === 'trend' ? <circle cx={x(i)} cy={y(n)} r={7} fill={fred.purple} opacity={p} />
              : <rect x={x(i) - Math.min(60, 340 / series.length)} y={Math.min(from, to)} rx={7}
                width={Math.min(120, 680 / series.length)} height={Math.max(1, Math.abs(from - to))}
                fill={n >= base ? fred.purple : fred.gray} />}
            <text x={x(i)} y={Math.max(20, y(Math.max(n, base)) - 13)} textAnchor="middle" fill={fred.ink} fontSize={type.small}>{vals[i]}</text>
            <text x={x(i)} y={462} textAnchor="middle" fill={fred.gray} fontSize={type.small}>{items[i].label}</text>
          </g>;
        })}
      </svg>
    </>;
  }
  const sorted = mode === 'ranks' ? items.map((item, i) => ({ item, src: assets[i] }))
    .sort((a, b) => (b.item.value ?? 0) - (a.item.value ?? 0)) : [];
  return <>
    <Head text={title} detail={caption} style={inside(8, 9, 84, 13)} />
    {mode === 'ranks' ? sorted.map(({ item, src: asset }, i) => <React.Fragment key={i}>
      <Plane src={asset} box={[7 + i * 29, 26, 27, 39]} style={appear(ease((t - i * .2) / .38))} />
      <Head text={String(item.value ?? '')} detail={item.label} style={inside(7 + i * 29, 68, 27, 17)} />
    </React.Fragment>) : mode === 'share' ? <>
      <div style={{ ...inside(8, 33, 84, 14), display: 'flex', background: palette.hairlineDark, borderRadius: sp(1), overflow: 'hidden' }}>
        {items.map((i, k) => <div key={k} style={{ width: (total ? Math.max(0, i.value ?? 0) / total : 0) * 100 * p + '%',
          background: k % 2 ? fred.ink : fred.purple, color: fred.canvas, borderRight: `2px solid ${fred.canvas}`,
          display: 'grid', placeItems: 'center', fontSize: type.body, overflow: 'hidden' }}>{i.value}</div>)}
      </div>
      <Rail items={items} active={active} weight={v.choreography ? v.weight : undefined} horizontal style={inside(8, 55, 84, 17)} />
    </> : <div style={{ ...inside(8, 28, 84, 56), display: 'grid', alignContent: 'space-around' }}>
      {items.map((i, k) => <div key={k} style={{ display: 'grid', alignItems: 'center', gridTemplateColumns: '20% 1fr 10%', gap: sp(3), fontSize: type.body }}>
        <b>{i.label}</b><div style={{ height: sp(3), background: palette.hairlineDark, borderRadius: sp(3), overflow: 'hidden' }}>
          <div style={{ width: Math.abs(i.value ?? 0) / max * v.phase(i.at ?? k * .14, v.choreography ? .65 : .45, 'travel') * 100 + '%', height: '100%',
            background: i.value && i.value < 0 ? fred.gray : fred.purple }} />
        </div><b style={{ opacity: v.phase((i.at ?? k * .14) + (v.choreography ? .14 : 0), .30) }}>{i.value}</b>
      </div>)}
    </div>}
  </>;
}

type Point = [number, number];
function Flow(v: View) {
  const { items, mode, title, caption, p, assets } = v;
  const n = items.length;
  const horizontal = (i: number) => 160 + i * 880 / Math.max(1, n - 1);
  const points: Point[] = items.map((_, i) => {
    if (mode === 'layer' || mode === 'funnel') return [600, 118 + i * 230 / Math.max(1, n - 1)];
    if (mode === 'split') return i === 0 ? [195, 215] : [910, 100 + (i - 1) * 220 / Math.max(1, n - 2)];
    if (mode === 'merge') return i === n - 1 ? [1000, 215] : [255, 100 + i * 220 / Math.max(1, n - 2)];
    if (mode === 'parallel') return [i % 2 ? 970 : 230, i < 2 ? 125 : 310];
    return [horizontal(i), 215];
  });
  const edges: [Point, Point][] = points.flatMap((a, i) => {
    if (mode === 'split') return i ? [[points[0], a] as [Point, Point]] : [];
    if (mode === 'merge') return i < n - 1 ? [[a, points[n - 1]] as [Point, Point]] : [];
    if (mode === 'parallel') return i % 2 === 0 && points[i + 1] ? [[a, points[i + 1]] as [Point, Point]] : [];
    return i ? [[points[i - 1], a] as [Point, Point]] : [];
  });
  const line = (a: Point, b: Point) => `M${a[0]} ${a[1]} C${(a[0] + b[0]) / 2} ${a[1]},${(a[0] + b[0]) / 2} ${b[1]},${b[0]} ${b[1]}`;
  return <>
    <Head text={title} detail={caption} style={inside(8, 10, 84, 14)} />
    <svg viewBox="0 0 1200 440" style={inside(6, 25, 88, 56)}>
      {edges.map(([a, b], i) => <path key={i} d={line(a, b)} fill="none" stroke={fred.purple} strokeWidth={4}
        pathLength={1} strokeDasharray={1} strokeDashoffset={1 - v.phase(v.choreography && mode === 'parallel' ? items[i * 2]?.at ?? 0 : i * .16, v.choreography ? .86 : .62, 'travel')} />)}
      {n >= 2 && (mode === 'bypass' || mode === 'loop') && <path d={
        mode === 'loop' ? `M${horizontal(n - 1)} 245 Q600 479 160 245`
          : `M160 195 Q600 -50 ${horizontal(n - 1)} 195`
      } stroke={fred.grayWeak} strokeWidth={4} fill="none" strokeDasharray="10 8" opacity={p} />}
      {points.map(([x, y], i) => {
        const sw = mode === 'funnel' ? Math.max(195, 460 - i * 78) : mode === 'layer' ? 410 : 204;
        const k = v.phase(items[i].at ?? i * .16, v.choreography ? .56 : .35);
        const text = items[i].label;
        return <g key={i} opacity={.48 + k * .52}>
          {mode === 'timeline' ? <circle cx={x} cy={y} r={12} fill={fred.purple} />
            : <rect x={x - sw / 2} y={y - 32} width={sw} height={64} rx={10}
                fill={mode === 'layer' && v.active === i ? palette.accentDim : fred.canvas}
                stroke={v.choreography ? palette.hairlineDark : i === v.active ? fred.purple : palette.hairlineDark} strokeWidth={2} />}
          {v.choreography && mode !== 'timeline' && <rect x={x - sw / 2} y={y - 32} width={sw} height={64} rx={10}
            fill="none" stroke={fred.purple} opacity={v.weight(i)} strokeWidth={2} />}
          <text x={x} y={mode === 'timeline' ? y + 55 : y + 9} textAnchor="middle" fill={fred.ink}
            fontWeight={760} fontSize={text.length > 12 ? type.micro : type.small}>{text}</text>
        </g>;
      })}
      {n >= 2 && ['relay', 'signal'].includes(mode) && (() => {
        const x = 160 + p * 880;
        return mode === 'signal' ? <circle cx={x} cy={173} r={10} fill={fred.purple} /> : <g transform={`translate(${x},135)`}>
          <rect x={-120} y={-18} width={240} height={37} fill={fred.ink} rx={11} />
          <text y={7} textAnchor="middle" fill={fred.canvas} fontSize={type.micro} fontFamily={font.mono}>
            {v.items[0]?.caption ?? '文件'}
          </text>
        </g>;
      })()}
    </svg>
    {mode === 'relay' && assets[0] && <Plane src={assets[0]} box={[7 + p * 49, 28, 36, 11]}
      style={{ borderBottom: guide }} />}
  </>;
}

function Index(v: View) {
  const { items, assets, mode, active, p, title } = v;
  const at = active % Math.max(1, assets.length);
  if (mode === 'outline') return <>
    <Plane src={assets[at]} box={[6, 14, 62, 68]} />
    <Head text={title} style={inside(71, 15, 24, 15)} />
    <Rail active={active} items={items} weight={v.choreography ? v.weight : undefined} style={inside(71, 32, 24, 51)} />
  </>;
  const wide = ['rail', 'files'].includes(mode);
  if (wide || mode === 'chapter') return <>
    <Head text={title} style={inside(6, 7, 87, 10)} />
    <Rail active={active} items={items} weight={v.choreography ? v.weight : undefined} horizontal={mode === 'chapter'} style={wide ? inside(6, 23, 29, 56) : inside(6, 18, 88, 13)} />
    <Plane key={at} src={assets[at]} box={wide ? [39, 19, 55, 62] : [16, 34, 68, 46]}
      style={mode === 'files' ? { borderTop: guide } : undefined} />
  </>;
  if (mode === 'stack') return <>
    <Head text={title} style={inside(7, 8, 84, 14)} />
    {assets.map((_, i) => <Plane key={i} src={assets[(at + assets.length - i - 1) % assets.length]}
      box={[15 + i * 1.5, 21 + i * 3, 59, 46]} style={{ transform: `rotate(${(i - assets.length / 2) * 3}deg)` }} />)}
  </>;
  if (mode === 'filmstrip' || mode === 'progress' || mode === 'itinerary') return <>
    <Head text={title} style={inside(6, 8, 88, 10)} />
    <Plane key={at} src={assets[at]} box={mode === 'itinerary' ? [25 + at * 4, 20, 44, 44] : [18, 19, 64, 48]} />
    {mode === 'filmstrip'
      ? assets.map((asset, i) => <Plane key={i} src={asset} box={[19 + i * 16, 70, 14, 14]}
        style={{ outline: i === at ? guide : undefined, opacity: i === at ? 1 : .55 }} />)
      : <Rail items={items} active={active} weight={v.choreography ? v.weight : undefined} horizontal style={inside(7, 71, 86, 12)} />}
  </>;
  return <>
    <Head text={title} style={inside(6, 8, 88, 10)} />
    {assets.map((asset, i) => {
      const col = mode === 'strip' ? i : i % 2;
      const row = mode === 'strip' ? 0 : Math.floor(i / 2);
      const w = mode === 'strip' ? 86 / assets.length - 1 : 41;
      const h = mode === 'strip' ? 42 : 27;
      return <Plane key={i} src={asset} box={[7 + col * (w + 2), (mode === 'strip' ? 28 : 19) + row * 32, w, h]}
        style={{ outline: !v.choreography && i === at ? guide : undefined,
          opacity: v.choreography ? .8 + .2 * v.weight(i) : i === at ? 1 : .6 + p * .2 }}>
        {v.choreography && <div style={{ ...inside(0, 0, 100, 100), border: guide, borderRadius: 'inherit',
          boxSizing: 'border-box', opacity: v.weight(i) }} />}
        <Tag active={!v.choreography && i === at} style={{ position: 'absolute', left: sp(1.5), bottom: sp(1.5) }}>{items[i]?.label}</Tag>
      </Plane>;
    })}
  </>;
}

function Scene(v: View) {
  const { mode, src, title, caption, p, assets, target, startFrom } = v;
  const overlay = ['caption', 'wash', 'location'].includes(mode);
  if (mode === 'diptych') return <>
    <Plane src={src} startFrom={startFrom} box={[6, 15, 44, 66]} mediaStyle={{ objectFit: 'cover' }} />
    <Plane src={assets[0]} box={[51, 15, 43, 66]} mediaStyle={{ objectFit: 'cover' }} style={appear(p)} />
  </>;
  if (mode === 'edge') return <>
    <Plane src={src} startFrom={startFrom} box={[37, 9, 68, 73]} mediaStyle={{ objectFit: 'cover' }} />
    <Head text={title} detail={caption} style={inside(7, 36, 27, 42)} />
  </>;
  const rect: [number, number, number, number] = mode === 'wide' ? [3, 12, 94, 72] : [0, 0, 100, 100];
  return <>
    <Plane src={src} startFrom={startFrom} box={rect}
      style={{ borderRadius: mode === 'wide' ? sp(1) : 0, clipPath: mode === 'clipPrep' ? `inset(${(1 - p) * 29}% 0)` : undefined }}
      mediaStyle={{ objectFit: 'cover',
        transformOrigin: `${target.x + target.w / 2}% ${target.y + target.h / 2}%`,
        transform: mode === 'zoom' ? `scale(${1 + .22 * p})` : undefined }}>
      {overlay && <AbsoluteFill style={{ background: mode === 'wash' ?
        `linear-gradient(to right, ${fred.ink}, transparent 69%)` : undefined }} />}
    </Plane>
    {mode === 'inset' && <Plane src={assets[0]} box={[63, 48, 31, 34]} style={appear(p)} mediaStyle={{ objectFit: 'cover' }} />}
    {mode === 'caption' && <Tag style={inside(6, 71, 24, 5)}>{title}</Tag>}
    {mode === 'wash' && <Head text={title} style={{ ...inside(7, 36, 48, 28), color: fred.canvas }} />}
    {mode === 'location' && <div style={{ ...inside(7, 59, 30, 14), borderBottom: guide, ...appear(p), color: fred.canvas,
      fontSize: type.s, fontWeight: 790, textShadow: fred.shadowWindow }}>{title}</div>}
  </>;
}

function Analysis(v: View) {
  const { mode, src, assets, items, p, active, title, caption, t, startFrom } = v;
  if (mode === 'check') return <>
    <Head text={title} style={inside(8, 10, 84, 12)} />
    <Plane src={src} startFrom={startFrom} box={[8, 27, 84, 32]} />
    <div style={{ ...inside(8, 66, 83, 10), display: 'flex', gap: sp(2), alignItems: 'center', ...appear(p) }}>
      <div style={{ color: palette.ok, fontWeight: 850, fontSize: type.s }}>✓</div>
      <Head text={caption} />
    </div>
  </>;
  if (mode === 'reframe') return <>
    <Plane src={src} box={[7, 18, 62, 52]} />
    <div style={{ ...inside(66, 48, 27, 26), ...panel, ...appear(p), padding: sp(3), height: 'auto', borderLeft: guide }}>
      <Head text={title} detail={caption} />
    </div>
  </>;
  if (mode === 'stack' || mode === 'layers') return <>
    <Head text={title} style={inside(8, 8, 84, 13)} />
    {assets.map((asset, i) => <React.Fragment key={i}>
      <Plane src={asset} box={mode === 'stack' ? [10 + i * 34, 25 + i * 15, 47, 35] : [9 + i * 16, 23 + i * 16, 65 - i * 9, 28]}
        style={appear(ease((t - i * .26) / .45))} />
      <Tag style={{ position: 'absolute', left: 11 + i * 20 + '%', top: 25 + i * 16 + '%' }} active={i === active}>
        {items[i]?.label}
      </Tag>
    </React.Fragment>)}
  </>;
  if (mode === 'receipt') return <>
    <Plane src={src} startFrom={startFrom} box={[7, 18, 54, 60]} />
    <Head text={title} style={inside(64, 17, 29, 13)} />
    <Rail items={items} active={active} weight={v.choreography ? v.weight : undefined} style={inside(64, 33, 30, 43)} />
  </>;
  if (mode === 'rewrite') return <>
    <Head text={title} style={inside(8, 11, 84, 14)} />
    <div style={{ ...inside(8, 34, 84, 37), display: 'grid', gap: sp(2), fontSize: type.m, fontWeight: 820 }}>
      <div style={{ position: 'relative', width: 'max-content' }}>{read(items[0])}
        <div style={{ position: 'absolute', width: `${p * 100}%`, top: '52%', height: sp(.7), background: palette.danger }} />
      </div>
      <div style={{ opacity: ease((t - .4) / .45), color: fred.purple }}>{read(items[1])}</div>
    </div>
  </>;
  const math = mode === 'equation' || mode === 'decompose';
  return <>
    <Head text={title} detail={caption} style={inside(8, 10, 84, 14)} />
    <div style={{
      ...inside(8, 29, 84, 48), display: 'grid', alignContent: 'center', gap: sp(2),
      gridTemplateColumns: mode === 'decompose' ? `repeat(${Math.max(1, items.length)}, 1fr)` : undefined,
    }}>
      {items.map((item, i) => <div key={i} style={{
        ...appear(ease((t - (item.at ?? i * .38)) / .35)), borderBottom: mode === 'rule' ? guide : undefined,
        borderLeft: mode === 'dependency' ? guide : undefined, padding: sp(2.5), display: 'grid',
        gridTemplateColumns: mode === 'decompose' ? undefined : '1fr 1fr', gap: sp(1),
      }}>
        <div style={{ fontSize: type.s, fontWeight: 820 }}>{item.label}</div>
        <div style={{ fontSize: math ? type.s : type.body, color: i === active ? fred.purple : fred.gray }}>{read(item)}</div>
      </div>)}
    </div>
    {mode === 'decompose' && <Tag active style={{ position: 'absolute', left: '8%', bottom: '15%' }}>
      合计 {Number(items.reduce((sum, i) => sum + (i.value ?? 0), 0).toFixed(4))}
    </Tag>}
  </>;
}

function Bridge(v: View) {
  const { mode, src, assets, p, title, caption, target, t, duration, items } = v;
  if (mode === 'freeze' || mode === 'section' || mode === 'local') return <>
    {mode === 'freeze' ? <Freeze frame={0}><Plane src={src} box={[4, 8, 92, 76]} mediaStyle={{ objectFit: 'cover' }} /></Freeze>
      : <Plane src={src} box={mode === 'local' ? [6, 15, 58, 66] : [4, 8, 92, 76]} mediaStyle={{ objectFit: 'cover' }}>
      {mode === 'local' && <Mark p={p} target={target} mode="bracket" />}
    </Plane>}
    {mode === 'local' ? <Plane box={[68, 25, 26, 38]} style={appear(p)}><Crop src={src} target={target} /></Plane>
      : <Tag active style={{ position: 'absolute', left: '8%', top: mode === 'section' ? '36%' : '66%', ...appear(p) }}>
        {mode === 'section' ? title : caption}
      </Tag>}
  </>;
  const phase = short((t - duration * .4) / .42);
  const q = ease(phase);
  const rect: [number, number, number, number] = [5, 9, 90, 75];
  const wipe = mode === 'cover' ? `inset(0 0 0 ${100 * (1 - q)}%)` :
    mode === 'rise' ? `inset(${100 * (1 - q)}% 0 0 0)` :
    mode === 'reveal' ? `inset(${(1 - q) * 48}% ${(1 - q) * 50}%)` : undefined;
  return <>
    <Plane src={assets[0]} box={rect} mediaStyle={{ objectFit: 'cover' }} />
    <Plane src={assets[1]} box={rect} mediaStyle={{ objectFit: 'cover' }} style={{
      clipPath: wipe, maskImage: v.choreography && mode === 'match' ? softEdge(travel(phase)) : undefined,
      opacity: v.choreography && mode === 'match' ? 1 : mode === 'glance' ? Number(phase > .4 && t < duration * .74) :
        mode === 'match' || mode === 'roll' ? Number(phase > .5) : mode === 'exposure' ? q : wipe ? Number(q > 0) : p,
      filter: mode === 'exposure' ? `brightness(${1 + .13 * (1 - q)})` : undefined,
    }} />
    {(mode === 'match' || mode === 'roll') && <Tag active style={{ position: 'absolute', left: '9%', top: '72%' }}>
      {mode === 'match' ? title : items[phase > .5 ? 1 : 0]?.label}
    </Tag>}
  </>;
}

const groups: Record<string, (props: View) => React.JSX.Element> = {
  capture: Capture, focus: Focus, document: Document, compare: Compare, measure: Measure, flow: Flow,
  index: Index, scene: Scene, analysis: Analysis, bridge: Bridge,
};

const screenshot = 'shots/002/paper-fig9-16x9.png';
const localClips = 'episodes/harness2/handoff/';
const archive = localClips + 'archived.png';
const copied = localClips + 'copied.png';
const defaultAssets = [screenshot, 'shots/002/paper-pipeline-16x9.png',
  'shots/002/paper-fig14-wbcode-16x9.png', 'shots/002/paper-components-16x9.png'];
const defaultItems = [{ label: '核对标的', value: 35.5, caption: '原脚本初算', at: 0 },
  { label: '纳入贷项', value: -10.25, caption: '负数也计入', at: .65 },
  { label: '重算合计', value: -5, caption: '回查原始账本', at: 1.3 }];
const defaultTarget = { x: 12, y: 28, w: 43, h: 14 };

export const fredPreview = (spec: FredSpec): FredProps => ({
  src: spec.group === 'capture' ? 'video/hf-tour.mp4'
    : spec.group === 'scene' ? 'video/broll-keyboard.mp4'
    : spec.group === 'document' ? archive : screenshot,
  assets: spec.mode === 'compare' && spec.group === 'document' ? [copied] :
    spec.group === 'scene' ? ['video/broll-keyboard.mp4'] : defaultAssets,
  items: defaultItems, target: defaultTarget,
  targets: [defaultTarget, { x: 51, y: 52, w: 35, h: 13 }],
  title: spec.label, caption: '根据原始凭证核对',
});

function FredTemplate({ spec, props }: { spec: FredSpec; props: FredProps }) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  if (props.harnessRework) return <HarnessRework shot={props.harnessRework.shot} t={props.harnessRework.start+t} />;
  if (props.harnessContract) return <HarnessContractSequence scene={props.harnessContract} time={t} refined={props.harnessContractRefined} />;
  if (props.harnessCut) return <HarnessCut scene={props.harnessCut} from={props.startFrom}
    time={t + (props.harnessLedgerAt ?? 0)} ledgerFlow={props.harnessLedgerAt !== undefined} />;
  if (props.harnessEvidence === 'recall') return <HarnessPaperBench at={t} previous={null} recall />;
  if (props.harnessEvidence) return <HarnessEvidence scene={props.harnessEvidence}
    time={t + (props.harnessEvidenceAt ?? 0)} from={props.startFrom} src={props.src}
    reduced={props.harnessEvidence === 'scores' && props.harnessEvidenceAt !== undefined} />;
  if (props.harnessOpeningAt !== undefined) return <HarnessOpening at={props.harnessOpeningAt + t}
    paperBench={props.harnessPaperBench} cutHandoff={props.harnessCutHandoff} cleanDateTransition={props.cleanDateTransition} />;
  const duration = props.segmentDuration ?? durationInFrames / fps;
  const { items = [], assets = [], target = defaultTarget, targets = [], cue = .12 } = props;
  const active = Math.max(0, items.reduce((last, item, index) => t >= (item.at ?? index * .8) ? index : last, 0));
  const layout = groups[spec.group];
  const staged = props.choreography === 'stageshow';
  const phase: View['phase'] = (at, length, kind = 'arrive') =>
    (staged ? (kind === 'travel' ? travel : arrive) : ease)(progress(t, at, length));
  const weight = (index: number) => {
    if (index >= items.length) return Number(index === active);
    const entry = index === 0 ? 1 : phase(items[index].at ?? index * .8, .23);
    const exit = index + 1 < items.length ? phase(items[index + 1].at ?? (index + 1) * .8, .23) : 0;
    return Math.max(0, entry - exit);
  };
  const inMotion = ['relay', 'signal', 'underline', 'swipe'].includes(spec.mode);
  const p = phase(cue, staged ? (inMotion ? .84 : .68) : ['relay', 'signal'].includes(spec.mode) ? .84 : .48,
    inMotion ? 'travel' : 'arrive');
  return <AbsoluteFill style={{ background: stage, fontFamily: font.sans, color: fred.ink, overflow: 'hidden' }}>
    {layout({ ...props, mode: spec.mode, t, duration, items, assets, target, targets, p, active, phase, weight })}
  </AbsoluteFill>;
}

export const FRED_COMPONENTS = Object.fromEntries(FRED_TEMPLATES.map(spec => {
  const Template: React.FC<FredProps> = props => <FredTemplate spec={spec} props={Object.keys(props).length ? props : fredPreview(spec)} />;
  return [spec.id, Template];
}));
