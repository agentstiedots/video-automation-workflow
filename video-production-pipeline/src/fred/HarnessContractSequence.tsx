import React, { type ReactNode } from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { font, fred, openingInk as ink, paperBenchInk as bench, sp, type } from '../kit';
import { arrive, progress, travel } from './choreography';
import { HarnessPaperBench } from './HarnessPaperBench';

export type ContractScene = 'read' | 'rule' | 'swap' | 'bench';
const contractA = [
  "第一条 服务内容：数据治理咨询。",
  "第二条 服务期限：2026-01-01 至 2026-12-31。",
  "第三条 甲方义务：按期付款。",
  "第四条 乙方义务：按季度交付报告。",
  "第五条 保密：五年。",
  "第六条 知识产权：归甲方。",
  "第七条 不可抗力：按法律规定处理。",
  "第八条 通知：书面送达。",
  "第九条 转让：未经对方书面同意不得转让。",
  "第十条 终止：任一方提前 30 日书面通知可终止本协议。",
  "第十一条 续约：除非任一方在期满前 60 日书面提出不再续约，否则本协议自动顺延一年，顺延期间不另签协议。",
  "第十二条 争议解决：仲裁。",
  "第十三条 其他：未尽事宜另行协商。"
];
const contractB = [
  [
    "第一条 服务内容",
    "乙方向甲方提供数据治理咨询服务，包括字段盘点、主数据建模与交付培训。"
  ],
  [
    "第二条 服务期限",
    "本协议自 2026 年 1 月 1 日起生效，至 2026 年 12 月 31 日止。"
  ],
  [
    "第三条 服务费用",
    "服务费总额为人民币肆拾捌万元整，分四期支付，每期壹拾贰万元，于每季度首月十日前支付。"
  ],
  [
    "第四条 交付标准",
    "乙方应在每季度末提交《字段盘点报告》，报告需覆盖甲方 CRM 与 ERP 两个系统的全部客户主数据字段。"
  ],
  [
    "第五条 保密",
    "双方对履约过程中知悉的对方商业信息承担保密义务，保密期限自本协议签订之日起五年。"
  ],
  [
    "第六条 违约责任",
    "任何一方逾期履行义务超过十五日的，守约方有权要求违约方按合同总额的百分之五支付违约金。"
  ],
  [
    "第七条 争议解决",
    "因本协议产生的争议，双方应友好协商；协商不成的，提交上海国际经济贸易仲裁委员会仲裁。"
  ],
  [
    "第八条 续约",
    "双方确认，本协议期满后继续履行，续约期间为 2027 年 1 月 1 日至 2027 年 12 月 31 日。"
  ],
  [
    "第九条 其他",
    "本协议一式两份，双方各执一份，自双方签章之日起生效。未尽事宜，双方另行协商。"
  ]
];

const source = 'episodes/harness2/fred-full/';
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const close = { x: 203, y: -752, width: 1416, angle: -3 };
const full = { x: 493, y: 63, width: 726, angle: -4 };
const dock = { x: 840, y: 104, width: 640, angle: -4 };

type Pose = typeof close;
const between = (a: Pose, b: Pose, k: number): Pose => ({
  x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), width: mix(a.width, b.width, k),
  angle: mix(a.angle, b.angle, k),
});

const Desk = () => <Img src={staticFile(source + 'opening-desk.png')}
  style={{ width: '100%', height: '100%', objectFit: 'cover' }} />;

const Sheet: React.FC<{ pose: Pose; name: string; children: ReactNode; opacity?: number }> =
({ pose, name, children, opacity = 1 }) => <div style={{
  position: 'absolute', left: 0, top: 0, width: 800, height: 1040, overflow: 'hidden',
  transform: `translate(${pose.x}px,${pose.y}px) rotate(${pose.angle}deg) scale(${pose.width / 800})`,
  transformOrigin: 'left top', boxSizing: 'border-box', opacity, boxShadow: ink.shadow,
  fontFamily: font.sans, color: bench.recess,
  background: `linear-gradient(130deg, ${fred.canvas}, ${ink.paper})`,
}}>
  <div style={{ margin: `${sp(7)}px ${sp(5.5)}px 0`, borderBottom: `1px solid ${bench.rule}`,
    paddingBottom: sp(2), display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
    <span style={{ fontSize: type.s }}>服务合同</span>
    <span style={{ fontSize: type.micro, color: ink.muted }}>{name}</span>
  </div>
  {children}
  <div style={{ position: 'absolute', right: sp(5.5), bottom: sp(4), fontSize: type.micro,
    color: ink.muted }}>1 / 1</div>
</div>;

const ClauseRead: React.FC<{ time: number }> = ({ time }) => {
  const unread = 1 - .89 * arrive(progress(time, .27, .41));
  const lines = ['除非任一方在期满前 60 日书面提出不再续约，', '否则本协议自动顺延一年，顺延期间不另签协议。'];
  return <div style={{ fontSize: type.small, lineHeight: 1.67 }}>
    {lines.map((line, index) => {
      const letters = Array.from(line);
      const phrase = line.indexOf('自动顺延');
      const start = index ? 1.72 : .67;
      const length = index ? 1.09 : 1.04;
      const visible = Math.floor(progress(time, start, length) * letters.length);
      return <div key={line} style={{ whiteSpace: 'pre' }}>
        {letters.map((char, i) => <span key={i} style={{
          position: 'relative',
          color: i >= visible ? `color-mix(in srgb, ${bench.recess} ${unread * 100}%, transparent)`
            : phrase >= 0 && i >= phrase && i < phrase + 4 ? ink.blue : bench.recess,
        }}>{char}{i === visible && time >= start && <span style={{
          position: 'absolute', left: 0, top: '13%', width: sp(.3), height: '75%', background: ink.blue,
        }} />}</span>)}
      </div>;
    })}
  </div>;
};

const Answer: React.FC<{ time: number; refined?: boolean }> = ({ time, refined }) => {
  const found = arrive(progress(time, .13, .37));
  const rule = arrive(progress(time, 1.42, .44));
  const cleared = travel(progress(time, 2.13, .37));
  return <div style={{ position: 'absolute', left: sp(4.8), right: sp(4.8), top: sp(91.5),
    background: ink.paper, boxShadow: ink.shadow, opacity: found, padding: sp(2.1),
    transform: `translateY(${sp(1) * (1 - found)}px)` }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <span style={{ fontSize: type.small, color: ink.muted }}>模型回填 · 续约日期</span>
      <span style={{ position: 'relative', fontSize: type.body, fontVariantNumeric: 'tabular-nums' }}>
        <span style={{ color: ink.red, opacity: Math.max(0, 1 - 2 * cleared) }}>2027-01-01</span>
        <span style={{ position: 'absolute', right: 0, color: ink.blue, opacity: Math.max(0, 2 * cleared - 1),
          whiteSpace: 'nowrap' }}>{refined ? '留空' : 'null'}</span>
      </span>
    </div>
    <div style={{ fontSize: type.small + sp(1) * (1 - arrive(progress(time, 2.80, .28))), color: ink.blue, marginTop: sp(.8), opacity: rule }}>
      原文明写续约日期才填，没写就留空。
    </div>
  </div>;
};

const FirstPage: React.FC<{ pose: Pose; time: number; answer?: number; opacity?: number; refined?: boolean }> =
({ pose, time, answer, opacity, refined }) => <Sheet name="合成合同 A" pose={pose} opacity={opacity}>
  <div style={{ position: 'absolute', left: sp(5.5), right: sp(5.5), top: sp(20),
    fontSize: type.micro, color: ink.muted, lineHeight: 2.01 }}>
    {contractA.slice(0, 10).map(line => <div key={line}>{line}</div>)}
  </div>
  <div style={{ position: 'absolute', left: sp(5.5), right: sp(5.5), top: sp(72) }}>
    <div style={{ fontSize: type.small, marginBottom: sp(1) }}>第十一条　续约</div>
    <ClauseRead time={time} />
  </div>
  <div style={{ position: 'absolute', left: sp(5.5), right: sp(5.5), top: sp(93),
    fontSize: type.micro, lineHeight: 2, color: ink.muted }}>
    {contractA.slice(11).map(line => <div key={line}>{line}</div>)}
  </div>
  {answer !== undefined && <Answer time={answer} refined={refined} />}
</Sheet>;

const Holdout: React.FC<{ pose: Pose; opacity?: number; emphasis?: number }> = ({ pose, opacity, emphasis = 0 }) =>
  <Sheet name="合成合同 B" pose={pose} opacity={opacity}>
    <div style={{ position: 'absolute', top: sp(20), left: sp(5.5), right: sp(5.5), color: ink.muted }}>
      {contractB.slice(0, 7).map(([title, body]) => <div key={title} style={{ marginBottom: sp(1.6) }}>
        <div style={{ fontSize: type.micro }}>{title}</div>
        <div style={{ fontSize: type.micro, lineHeight: 1.35 }}>{body}</div>
      </div>)}
    </div>
    <div style={{ position: 'absolute', left: sp(5.5), right: sp(5.5), top: sp(94) }}>
      <div style={{ fontSize: type.small, marginBottom: sp(.6) }}>第八条　续约</div>
      <div style={{ fontSize: type.small, lineHeight: 1.56 }}>
        双方确认，本协议期满后继续履行，续约期间为 <span style={{ color: ink.blue, whiteSpace: 'nowrap',
          backgroundImage: `linear-gradient(${ink.yellow}, ${ink.yellow})`, backgroundSize: `${emphasis * 100}% 75%`,
          backgroundPosition: 'left center', backgroundRepeat: 'no-repeat' }}>2027 年 1 月 1 日</span>至 2027 年 12 月 31 日。
      </div>
      <div style={{ marginTop: sp(1.1), color: ink.muted, fontSize: type.micro }}>{contractB[8].join('　')}</div>
    </div>
  </Sheet>;

export const HarnessContractSequence: React.FC<{ scene: ContractScene; time: number; refined?: boolean }> = ({ scene, time, refined }) => {
  if (scene === 'bench') {
    return <HarnessPaperBench at={8.9 + time} previous={<Desk />} taskPaper={(slide, docked) =>
      <Holdout pose={between(dock, { x: 192, y: 466, width: 226, angle: 0 }, slide)} opacity={1 - docked} />} />;
  }
  const push = travel(progress(time, .27, .94));
  const swap = travel(progress(time, refined ? .04 : .14, refined ? .55 : .66));
  const pull = travel(progress(time, refined ? 1.73 : 1.38, refined ? .87 : 1.23));
  // Both contracts put their renewal clause at the same screen position during the exchange.
  const newClose: Pose = { ...close, x: close.x + 1780 * (1 - swap), y: -1040 + 135 * (1 - swap) };

  return <AbsoluteFill style={{ overflow: 'hidden', background: ink.blue }}>
    <Desk />
    {scene === 'read' && <FirstPage pose={between(full, close, push)} time={time} />}
    {scene === 'rule' && <FirstPage pose={close} time={3} answer={time} refined={refined} />}
    {scene === 'swap' && <>
      {swap < 1 && <FirstPage pose={{ ...close, x: close.x - 1680 * swap }}
        time={3} answer={3.1} refined={refined} />}
      {swap > 0 && <Holdout pose={between(newClose, dock, pull)} emphasis={refined ? arrive(progress(time, .61, .29)) * (1 - pull) : 0} />}
    </>}
  </AbsoluteFill>;
};
