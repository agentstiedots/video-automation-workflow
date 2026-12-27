import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { font, fred, openingInk as ink, paperBenchInk as bench, sp, type } from '../kit';
import { arrive, progress, travel } from './choreography';

const source = staticFile('episodes/harness2/fred-full/contract-holdout.png');
const between = (a: number, b: number, p: number) => a + (b - a) * p;

const text = { fontFamily: font.sans, fontWeight: 800, lineHeight: 1.15 } as const;

const Note: React.FC<{
  x: number; y: number; title: string; fill: string; width?: number; opacity?: number;
}> = ({ x, y, title, fill, width = 186, opacity = 1 }) => (
  <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <path d={`M4 8 H${width - 7} L${width + 4} 74 H6 Z`} fill={fred.ink} opacity=".28" />
    <path d={`M0 5 H${width - 17} L${width} 24 V71 H0 Z`} fill={bench.paperEdge} />
    <path d={`M0 0 H${width - 17} L${width} 19 V68 H0 Z`} fill={fill} />
    <path d={`M${width - 17} 0 V19 H${width} Z`} fill={bench.recess} opacity=".17" />
    <path d="M0 68 H115" stroke={fred.canvas} opacity=".68" strokeWidth="2" />
    <rect x={sp(1.6)} y={sp(1.8)} width={sp(.45)} height={sp(4.9)} rx={sp(.2)} fill={ink.blueDeep} />
    <text x={sp(3.45)} y={45} fill={bench.recess} fontFamily={font.sans} fontWeight={850} fontSize={type.body}>{title}</text>
  </g>
);

const FixtureName: React.FC<{ x: number; label: string; activity: number }> = ({ x, label, activity }) => (
  <g transform={`translate(${x} 747)`}>
    <circle cx="-27" cy="-11" r="5" fill={bench.rule} />
    <circle cx="-27" cy="-11" r="5" fill={ink.yellow} opacity={activity} />
    <text fill={bench.caption} fontFamily={font.sans} fontSize={type.s} fontWeight="750">{label}</text>
  </g>
);

const Wire: React.FC<{ d: string }> = ({d}) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={fred.ink} strokeWidth="28" opacity=".5" />
    <path d={d} stroke={bench.rule} strokeWidth="21" opacity=".55" />
    <path d={d} stroke={bench.recess} strokeWidth="14" />
    <path d={d} stroke={bench.track} strokeWidth="5" />
    <path d={d} stroke={bench.trackLight} strokeWidth="1.5" opacity=".7" />
  </g>
);

export const HarnessPaperBench: React.FC<{ at: number; previous: React.ReactNode; recall?: boolean; taskPaper?: (slide: number, docked: number) => React.ReactNode }> = ({at,previous,recall,taskPaper}) => {
  const t = recall ? 4.82 + at * .52 : at - 8.9;
  const room = arrive(progress(t,.08,.56));
  const slide = travel(progress(t,.14,1.35));
  const execute = arrive(progress(t,1.38,.66));
  const result = travel(progress(t,2.50,.66));
  const fork = travel(progress(t,3.03,.78));
  const merge = travel(progress(t,3.86,.61));
  const archive = recall ? 1 : travel(progress(t,4.47,.73));
  const handoff = travel(progress(t,5.03,.59));
  const arrived = arrive(progress(t,5.47,.25));
  const docked = travel(progress(t,1.32,.34));
  const index = t < 2.97 ? 0 : t < 4.50 ? 1 : 2;
  const cardX = between(806.4,192,slide), cardY = between(280.8,466,slide);
  return <AbsoluteFill style={{ overflow: 'hidden', background: bench.ground }}>
    {previous}
    <AbsoluteFill style={{ opacity: room, ...text, color: bench.caption, background:
      `radial-gradient(ellipse at 33% 17%, ${bench.table}, ${bench.ground} 70%, ${bench.recess})` }}>
      <div style={{ position:'absolute', left:sp(14), top:sp(8), color:fred.canvas, fontSize:type.xl, letterSpacing:'-.06em' }}>Harness²</div>
      <div style={{ position:'absolute', right:sp(14), top:sp(11), color:bench.caption, fontSize:type.small }}>论文机制示意</div>
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" aria-hidden>
        <defs>
          <pattern id="paper-bench-dots" width="31" height="31" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill={bench.rule} opacity=".27" />
          </pattern>
          <linearGradient id="paper-bench-bed" x1="0" y1="0" x2=".86" y2="1">
            <stop stopColor={bench.table} /><stop offset="1" stopColor={bench.ground} />
          </linearGradient>
          <linearGradient id="paper-bench-alloy" x1="0" y1="0" x2=".64" y2="1">
            <stop stopColor={fred.canvas} /><stop offset=".46" stopColor={bench.steel} />
            <stop offset="1" stopColor={bench.rule} />
          </linearGradient>
          <filter id="paper-bench-fixture-shadow" x="-35%" y="-40%" width="190%" height="205%">
            <feDropShadow dx="10" dy="16" stdDeviation="14" floodColor={fred.ink} floodOpacity=".43" />
          </filter>
        </defs>

        <rect x="83" y="282" width="1738" height="521" rx={sp(4)} fill={fred.ink} opacity=".33" />
        <rect x="90" y="273" width="1738" height="514" rx={sp(4)} fill="url(#paper-bench-bed)" stroke={bench.edge} strokeWidth="2" />
        <rect x="108" y="291" width="1702" height="478" rx={sp(3)} fill="url(#paper-bench-dots)" stroke={bench.rule} strokeOpacity=".2" />
        <path d="M129 273 H1755" stroke={bench.trackLight} opacity=".3" strokeWidth="2" />

        <Wire d="M370 507 H566 Q596 507 637 479 H915" />
        <Wire d="M555 507 Q595 507 637 562 H915" />
        <Wire d="M895 479 Q963 479 1010 522 H1365 M895 562 Q963 562 1010 522" />
        <Wire d="M1350 522 H1649" />

        <g transform="translate(152 402)" filter="url(#paper-bench-fixture-shadow)">
          <path d="M0 36 H316 V251 Q316 279 286 280 H27 Q0 278 0 250 Z" fill={bench.edge} />
          <rect width="316" height="258" rx={sp(2.9)} fill="url(#paper-bench-alloy)" />
          <rect x="18" y="17" width="280" height="163" rx={sp(1.6)} fill={bench.recess} stroke={bench.ground} strokeWidth="5" />
          <path d="M32 28 H281 M35 168 H282" stroke={bench.trackLight} opacity=".37" strokeWidth="2" />
          <path d="M37 147 H277" stroke={bench.edge} strokeWidth="8" strokeLinecap="round" />
          <path d="M37 147 H277" pathLength="1" strokeDasharray="1" strokeDashoffset={1-execute}
            stroke={ink.yellow} strokeWidth="5" strokeLinecap="round" />
          <path d="M42 205 H105 M42 221 H92" stroke={bench.edge} strokeWidth="4" opacity=".7" />
          <circle cx="264" cy="219" r="14" fill={bench.recess} />
          <circle cx="264" cy="219" r="8" fill={ink.yellow} opacity={execute * (1 - result)} />
          {[32,284].map(x => <circle key={x} cx={x} cy="240" r="4" fill={bench.edge} />)}
        </g>

        <g transform="translate(715 413)" filter="url(#paper-bench-fixture-shadow)">
          <path d="M2 187 H302 L311 221 H12 Z" fill={bench.edge} />
          <path d="M273 29 H299 L320 106 L299 180 H273 Z" fill={bench.edge} />
          {[13,96].map(y => <g key={y} transform={`translate(0 ${y})`}>
            <rect width="294" height="79" rx={sp(1.15)} fill={bench.steel} />
            <rect x="10" y="8" width="269" height="61" rx={sp(.7)} fill={bench.recess} />
            <path d="M22 59 H262" stroke={bench.trackLight} opacity=".4" strokeWidth="2" />
            <path d="M277 12 H288 M277 60 H288" stroke={bench.rule} strokeWidth="3" />
          </g>)}
          <path d="M140 176 V203 H228" fill="none" stroke={bench.trackLight} strokeWidth="3" opacity=".65" />
          <rect x="230" y="189" width="59" height="28" rx={sp(.5)} fill={bench.recess} />
          <path d="M246 202 L254 209 L272 195" fill="none" stroke={ink.yellow} strokeWidth="3.5"
            strokeLinecap="round" opacity={merge} />
        </g>

        <g transform="translate(1235 416)" filter="url(#paper-bench-fixture-shadow)">
          <path d="M4 40 H286 V235 L264 253 H19 L4 231 Z" fill={bench.archiveEdge} />
          <rect x="0" y="4" width="286" height="223" rx={sp(1.85)} fill={bench.archive} />
          <path d="M14 23 H268 M14 211 H268" stroke={fred.canvas} strokeWidth="2" opacity=".52" />
          <rect x="22" y="37" width="242" height="132" rx={sp(.75)} fill={bench.recess} />
          {[48,84,120].map((y,i) => <g key={y}>
            <path d={`M35 ${y} H211 L226 ${y + 6} H248 V${y + 29} H35 Z`} fill={i === 2 ? bench.archive : bench.steel} opacity={i === 2 ? '.72' : '.44'} />
            <path d={`M39 ${y + 28} H245`} stroke={fred.canvas} opacity=".43" />
          </g>)}
          <rect x="106" y="185" width="73" height="11" rx="5.5" fill={bench.archiveEdge} />
        </g>

        <g transform="translate(1574 449)" filter="url(#paper-bench-fixture-shadow)">
          <path d="M1 25 H203 V114 L188 141 H17 L1 122 Z" fill={bench.paperEdge} />
          <path d="M0 0 H203 V102 L183 125 H20 L0 106 Z" fill={ink.paper} stroke={fred.canvas} strokeWidth="2" />
          <rect x="13" y="15" width="177" height="80" rx={sp(.75)} fill={bench.recess} />
          <path d="M14 94 H188" stroke={bench.rule} strokeWidth="4" />
          <path d="M14 94 H188" stroke={ink.yellow} strokeWidth="4" opacity={arrived} />
        </g>

        <FixtureName x={221} label="执行" activity={execute * (1 - result)} />
        <FixtureName x={757} label="试改、对照" activity={fork * (1 - archive)} />
        <FixtureName x={1279} label="经验库" activity={archive * (1-handoff)} />
        <FixtureName x={1609} label="下一题" activity={arrived} />

        <Note x={192} y={466} title="当前任务" fill={ink.paper} width={226} opacity={docked * (1-result)} />
        <Note x={between(212,541,result)} y={473} title="执行结果" fill={bench.bluePaper} opacity={execute * result * (1-fork)} />
        <Note x={between(520,755,fork) + merge*145} y={between(474,449,fork) + merge*14} title="原配置" fill={bench.bluePaper}
          opacity={Math.min(1,fork*2)*(1-archive)} />
        <Note x={between(520,755,fork) + merge*145} y={between(474,532,fork) - merge*14} title="试改版" fill={ink.paper}
          opacity={Math.min(1,fork*2)*(1-archive)} />
        <Note x={between(967,1285,archive) + handoff*304} y={between(490,461,handoff)} title="经验"
          fill={ink.yellow} width={171} opacity={archive} />
      </svg>
      <div style={{ position:'absolute', left:sp(14), bottom:sp(22), color:bench.caption, fontSize:type.s }}>
        {['从当前配置执行任务','用同一道题比较试改结果','把验证过的经验交给下一题'][index]}
      </div>
    </AbsoluteFill>
    {taskPaper ? taskPaper(slide, docked) : <Img src={source} style={{ position:'absolute', left:cardX, top:cardY, width:between(1036.8,226,slide),
      height:'auto', transformOrigin:'left center', transform:`rotate(${between(-4,0,slide)}deg)`,
      boxShadow:ink.shadow, opacity:1-docked }} />}
  </AbsoluteFill>;
};
