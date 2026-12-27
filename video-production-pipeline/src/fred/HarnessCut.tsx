import React, { type CSSProperties } from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig } from 'remotion';
import { font, fred, openingInk as ink, paperBenchInk as bench, sp, type } from '../kit';
import { arrive, progress, softEdge, travel } from './choreography';

export type HarnessCutScene = 'clause' | 'rule' | 'next' | 'terminal' | 'ledger';
const folder = 'episodes/harness2/fred-full/';
const media = (file: string) => staticFile(folder + file);
const box = (x: number, y: number, w: number): CSSProperties => ({
  position: 'absolute', left: x + '%', top: y + '%', width: w + '%',
});
const surface: CSSProperties = { width: '100%', display: 'block' };
const mix = (start: number, end: number, p: number) => start + (end - start) * p;
const quiet = { fontFamily: font.sans, fontSize: type.body, fontWeight: 500, lineHeight: 1.2 };
const light = `linear-gradient(110deg, ${ink.paper}, ${fred.stageEdge})`;

const Evidence: React.FC<{ file: string; style?: CSSProperties }> = ({ file, style }) =>
  <Img src={media(file)} style={{ ...surface, ...style }} />;

const Desk: React.FC = () => <Evidence file="opening-desk.png"
  style={{ height: '100%', objectFit: 'cover' }} />;

const clauseLines = [
  { text: '除非任一方在期满前 60 日书面提出不再续约，', start: .16, duration: 1.38 },
  { text: '否则本协议自动顺延一年，顺延期间不另签协议。', start: 1.56, duration: 1.20 },
];
const keyPhrase = '自动顺延';

const Clause: React.FC<{ time: number }> = ({ time }) => (
  <AbsoluteFill style={{ overflow: 'hidden', background: ink.blue }}>
    <Desk />
    <div style={{
      ...box(8, 22, 74), background: `linear-gradient(122deg, ${fred.canvas}, ${ink.paper})`,
      color: bench.recess, boxShadow: ink.shadow, transform: 'rotate(-4deg)', transformOrigin: 'left center',
      boxSizing: 'border-box', padding: `${sp(5)}px ${sp(7)}px ${sp(8)}px`,
      fontFamily: font.sans,
    }}>
      <div style={{ ...quiet, color: ink.muted, display: 'flex', justifyContent: 'space-between',
        paddingBottom: sp(2), borderBottom: `1px solid ${bench.steel}` }}>
        <span>第十一条　续约</span><span>合成合同</span>
      </div>
      <div style={{ marginTop: sp(3.5), fontSize: (type.s + type.m) / 2, lineHeight: 1.58 }}>
        {clauseLines.map(({ text, start, duration }) => {
          const characters = Array.from(text);
          const typed = Math.floor(progress(time, start, duration) * characters.length);
          const phraseAt = text.indexOf(keyPhrase);
          const reading = time >= start && time < start + duration;
          return <div key={text} style={{ whiteSpace: 'pre' }}>
            {characters.map((character, index) => (
              <span key={index} style={{
                position: 'relative',
                color: index >= typed ? 'transparent'
                  : phraseAt >= 0 && index >= phraseAt && index < phraseAt + keyPhrase.length ? ink.blue : bench.recess,
              }}>{character}{reading && index === typed && <span style={{
                position: 'absolute', left: 0, top: '14%', width: sp(.5), height: '73%',
                background: ink.blue,
              }} />}</span>
            ))}
          </div>;
        })}
      </div>
    </div>
  </AbsoluteFill>
);

const Rule: React.FC<{ time: number }> = ({ time }) => {
  const rule = arrive(progress(time, .34, .50));
  const cancel = travel(progress(time, 1.83, .31));
  const result = arrive(progress(time, 2.14, .36));
  return <AbsoluteFill style={{ overflow: 'hidden', color: bench.recess, fontFamily: font.sans,
    background: `radial-gradient(ellipse at 25% 30%, ${fred.canvas}, ${ink.paper} 67%, ${bench.paperEdge})` }}>
    <div style={{ ...box(7, 17, 93), boxShadow: ink.shadow }}>
      <Evidence file="opening-guessed-strip.png" style={{ opacity: .92 }} />
      <Evidence file="opening-corrected-strip.png" style={{ position: 'absolute', inset: 0,
        maskImage: softEdge(result, 'to left') }} />
      <div style={{ ...box(51.6, 75, 12 * cancel), height: sp(.85), background: ink.red,
        opacity: 1 - result, transform: 'rotate(-4deg)', transformOrigin: 'left' }} />
    </div>
    <div style={{ ...box(8, 45, 85), opacity: rule, transform: `translateY(${(1 - rule) * sp(2)}px)` }}>
      <div style={{ ...quiet, color: ink.muted }}>给 Agent 的提醒</div>
      <div style={{ fontSize: type.l, fontWeight: 600, marginTop: sp(2), lineHeight: 1.27 }}>
        原文写明日期，才填。<br />
        <span style={{ color: ink.blue }}>没写明，就留空。</span>
      </div>
      <div style={{ width: 49 * cancel + '%', height: sp(.68), marginTop: sp(1.15),
        background: ink.blue, opacity: cancel }} />
    </div>
  </AbsoluteFill>;
};

const Next: React.FC<{ time: number; hideEvidence?: boolean }> = ({ time, hideEvidence }) => {
  const dock = travel(progress(time, 1.28, 1.44));
  return <AbsoluteFill style={{ background: bench.ground, overflow: 'hidden' }}>
    <AbsoluteFill style={{
      background: `repeating-linear-gradient(90deg, transparent 0 95px, ${bench.trackLight}12 96px 97px), radial-gradient(ellipse at 40% 30%, ${ink.blue}, ${bench.ground} 78%)`,
    }} />
    <div style={{ ...box(7, 14, 38), ...quiet, color: bench.caption, opacity: 1 - dock }}>另一份合同</div>
    {!hideEvidence && <div style={{
      ...box(mix(4, 42, dock), mix(32, 26, dock), mix(92, 54, dock)),
      transform: `rotate(${mix(1, -4, dock)}deg)`, transformOrigin: 'left center', boxShadow: ink.shadow,
    }}>
      <Evidence file="contract-holdout.png" />
    </div>}
  </AbsoluteFill>;
};

const Run: React.FC<{ scene: 'terminal' | 'ledger'; time: number; from: number }> = ({ scene, time, from }) => {
  const { fps } = useVideoConfig();
  const terminal = scene === 'terminal';
  const crop = travel(progress(time, terminal ? .08 : .39, terminal ? .35 : .61));
  const focus = travel(progress(time, 1.22, .69));
  return <AbsoluteFill style={{
    background: terminal ? `radial-gradient(ellipse at 35% 15%, ${bench.table}, ${bench.ground} 79%)` : light,
    overflow: 'hidden',
  }}>
    {terminal ? <>
      <div style={{
        ...box(mix(6, -4, crop), mix(25, 7, crop), mix(127, 161, crop)),
        background: fred.canvas, overflow: 'hidden', boxShadow: fred.shadowWindow,
        borderRadius: sp(1.1),
      }}>
        <OffthreadVideo src={media('native-run.mp4')} trimBefore={Math.round(from * fps)} muted
          style={{ ...surface, transform: 'translateX(7%)' }} />
      </div>
    </> : <>
      <div style={{
        ...box(mix(-2, -28, crop), mix(-1, -18, crop), mix(106, 147, crop)),
        clipPath: `inset(0 0 ${30.4 * crop}% 0)`,
      }}>
        <OffthreadVideo src={media('local-ledger1.mp4')} trimBefore={Math.round(from * fps)} muted style={surface} />
      </div>
      <div style={{
        ...box(8.5, 46, .34), height: 34.2 * focus + '%', borderRadius: sp(.5),
        background: ink.blue, opacity: focus,
      }} />
    </>}
  </AbsoluteFill>;
};

const ledgerEntries = [
  ['第 1 笔', '入账', '100.25'],
  ['第 2 笔', '扣减', '−20.10'],
  ['第 3 笔', '入账', '5.00'],
] as const;

const LedgerFlow: React.FC<{ time: number }> = ({ time }) => {
  const restored = travel(progress(time, 4.05, .84));
  const change = progress(time, 5.30, .36);
  const matched = change >= .5;
  const valueOpacity = arrive(Math.abs(2 * change - 1));
  const showReceipt = arrive(progress(time, 1.01, .36));
  const confirmed = arrive(progress(time, 6.93, .35));
  const entered = travel(progress(time, 0, .39));
  return <AbsoluteFill style={{ background: ink.blueDeep, overflow: 'hidden',
    color: bench.recess, fontFamily: font.sans }}>
    <Img src={media('ledger-desk-grain.jpg')} style={{
      width: '100%', height: '100%', objectFit: 'cover', opacity: .88,
    }} />
    <AbsoluteFill style={{ background:
      `radial-gradient(ellipse at 22% 18%, ${bench.trackLight}17, transparent 64%), linear-gradient(136deg, transparent, ${bench.ground}91)` }} />
    <div style={{
      ...box(7, 11.8, 86), height: '71%', transformOrigin: '50% 45%',
      transform: `translateY(${(1 - entered) * sp(4)}px) rotate(${-2.1 + (.8 * entered)}deg)`,
      background: `linear-gradient(125deg, ${fred.canvas}, ${ink.paper} 62%, ${bench.paperEdge})`,
      boxShadow: `0 ${sp(.6)}px 0 ${bench.paperEdge}, ${ink.shadow}`,
      border: `1px solid ${fred.canvas}`, borderRadius: sp(.6), overflow: 'hidden',
    }}>
      <div style={{ ...box(5.2, 10, 89.6), display: 'flex', alignItems: 'baseline',
        justifyContent: 'space-between', borderBottom: `2px solid ${bench.rule}`, paddingBottom: sp(2.5) }}>
        <span style={{ fontSize: type.m, letterSpacing: '.025em' }}>第一份账</span>
        <span style={{ fontSize: type.small, color: ink.muted }}>按原账重绘</span>
      </div>

      <div style={{ ...box(5.2, 34, 57.8) }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr .86fr 1.05fr .7fr', alignItems: 'center',
          fontSize: type.small, color: ink.muted, padding: `0 ${sp(2)}px ${sp(.9)}px` }}>
          <span>交易</span><span>方向</span><span style={{ textAlign: 'right' }}>金额</span>
        </div>
        {ledgerEntries.map(([entry, kind, amount], i) => {
          const deduction = i === 1;
          const included = !deduction || restored >= .72;
          const marker = arrive(progress(time, [.10, .26, .19][i], .29));
          const color = included ? ink.blueDeep : ink.red;
          return <div key={entry} style={{
            position: 'relative', isolation: 'isolate', display: 'grid',
            gridTemplateColumns: '1fr .86fr 1.05fr .7fr', alignItems: 'center',
            height: sp(11.7), borderTop: `1px solid ${bench.rule}`, padding: `0 ${sp(2)}px`,
            fontSize: type.s,
          }}>
            {deduction && <div style={{
              position: 'absolute', inset: 0, zIndex: -1, width: `${restored * 100}%`,
              background: bench.bluePaper, opacity: .67,
            }} />}
            <span>{entry}</span><span style={{ color: ink.muted }}>{kind}</span>
            <span style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontSize: type.m }}>{amount}</span>
            <span style={{ justifySelf: 'end', opacity: marker, color, fontSize: type.body }}>
              {included ? '计入' : '漏算'}
            </span>
          </div>;
        })}
      </div>

      <div style={{ position: 'absolute', left: '66.5%', top: '34%', bottom: '11%',
        borderLeft: `1px dashed ${bench.rule}` }} />
      <div style={{
        ...box(70, 36, 24), opacity: showReceipt, transform: `translateY(${(1 - showReceipt) * sp(1.5)}px)`,
      }}>
        <div style={{ fontSize: type.small, color: ink.muted, paddingBottom: sp(1.6) }}>
          合计 · 本机回显
        </div>
        <div style={{ mixBlendMode: 'multiply', width: '85%', opacity: valueOpacity }}>
          <Evidence file={matched ? 'ledger1-after-value.png' : 'ledger1-before-value.png'} />
        </div>
        <div style={{ fontSize: type.small, color: ink.muted, marginTop: sp(1.1) }}>
          {matched ? '改动后' : '原规则'}
        </div>
        <div style={{
          color: ink.blueDeep, fontSize: type.body, opacity: confirmed, marginTop: sp(3.3),
          borderTop: `1px solid ${bench.rule}`, paddingTop: sp(1.5),
        }}>✓ 与原账一致</div>
      </div>
    </div>
  </AbsoluteFill>;
};

export const HarnessCut: React.FC<{ scene: HarnessCutScene; time: number; from?: number; hideEvidence?: boolean; ledgerFlow?: boolean }> = ({
  scene, time, from = 0, hideEvidence, ledgerFlow,
}) => {
  switch (scene) {
    case 'clause': return <Clause time={time} />;
    case 'rule': return <Rule time={time} />;
    case 'next': return <Next time={time} hideEvidence={hideEvidence} />;
    case 'terminal': return <Run scene={scene} time={time} from={from} />;
    case 'ledger': return ledgerFlow ? <LedgerFlow time={time} /> : <Run scene={scene} time={time} from={from} />;
  }
};
