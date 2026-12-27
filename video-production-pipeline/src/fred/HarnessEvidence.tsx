import React, { type ReactNode } from 'react';
import { AbsoluteFill, Img, OffthreadVideo, staticFile, useVideoConfig } from 'remotion';
import { font, fred, openingInk as ink, paperBenchInk as bench, sp, type } from '../kit';
import { arrive, progress, travel } from './choreography';

export type EvidenceScene = 'run' | 'picked' | 'archive' | 'transfer' | 'case' | 'chat' |
  'verify' | 'takeaway' | 'rule' | 'split' | 'scores' | 'receipts' | 'fit' | 'summary';

const full = 'episodes/harness2/fred-full/';
const handoff = 'episodes/harness2/handoff/';
const taskIds = ['NW-42', 'SY-70', 'SO-08', 'HX-12', 'ZK-19'];
const position = (x: number, y: number, w: number) => ({
  position: 'absolute' as const, left: x + '%', top: y + '%', width: w + '%',
});
const heading = { fontSize: type.m, fontWeight: 850, lineHeight: 1.08 };
const eyebrow = { fontSize: type.small, fontWeight: 750 };
const paper = { background: ink.paper, color: fred.ink, boxShadow: ink.shadow };

const Asset: React.FC<{
  file: string; x: number; y: number; w: number; from?: number; height?: number; opacity?: number;
}> = ({ file, x, y, w, from = 0, height, opacity = 1 }) => {
  const { fps } = useVideoConfig();
  const style = { width: '100%', display: 'block' as const };
  return <div style={{ ...position(x, y, w), ...paper, height, opacity, overflow: 'hidden' }}>
    {file.endsWith('.mp4')
      ? <OffthreadVideo src={staticFile(file)} trimBefore={Math.round(from * fps)} muted style={style} />
      : <Img src={staticFile(file)} style={style} />}
  </div>;
};

const Stage: React.FC<{ title: string; label: string; light?: boolean; children: ReactNode }> = ({
  title, label, light, children,
}) => <AbsoluteFill style={{
  overflow: 'hidden', fontFamily: font.sans, color: light ? bench.recess : bench.caption,
  background: light
    ? `linear-gradient(150deg, ${ink.paper}, ${bench.bluePaper})`
    : `radial-gradient(ellipse at 35% 10%, ${bench.table}, ${bench.ground} 76%)`,
}}>
  <div style={{ ...position(7, 8, 87), ...eyebrow, color: light ? ink.muted : ink.yellow }}>{label}</div>
  <div style={{ ...position(7, 13, 87), ...heading }}>{title}</div>
  {children}
</AbsoluteFill>;

const Underline: React.FC<{ x: number; y: number; w: number; amount: number }> = ({ x, y, w, amount }) =>
  <div style={{ ...position(x, y, w * amount), height: sp(.6), background: ink.blue,
    borderRadius: sp(1), opacity: amount }} />;

const Lesson: React.FC<{ x: number; y: number; w: number; children: ReactNode; opacity?: number }> = ({
  x, y, w, children, opacity = 1,
}) => <div style={{
  ...position(x, y, w), color: bench.recess, background: ink.yellow, boxShadow: ink.shadow,
  clipPath: 'polygon(0 0, 96% 0, 100% 35%, 100% 100%, 0 100%)',
  padding: `${sp(2)}px ${sp(3)}px`, borderBottom: `4px solid ${bench.paperEdge}`,
  fontSize: type.body, fontWeight: 800, boxSizing: 'border-box', opacity,
}}>{children}</div>;

const RuleLines: React.FC<{ time: number }> = ({ time }) => {
  const rules = ['只查目标工单', '只看截止前的记录', '选最后一次真正生效的回执'];
  return <div style={{ ...position(7, 76, 86), display: 'flex', gap: sp(4) }}>
    {rules.map((rule, index) => {
      const active = arrive(progress(time, [0, 1.3, 2.9][index], .33));
      return <div key={rule} style={{ fontSize: type.body, fontWeight: 800, color: bench.recess,
        padding: sp(1.5), background: ink.yellow, opacity: .22 + .78 * active }}>{rule}</div>;
    })}
  </div>;
};

const ScoreRows: React.FC<{ time: number; revealSparse?: boolean }> = ({ time, revealSparse }) => (
  <div style={{ ...position(7, 29, 86), ...paper, padding: sp(4), boxSizing: 'border-box',
    fontVariantNumeric: 'tabular-nums', fontSize: type.s }}>
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', color: ink.muted, ...eyebrow }}>
      <span>题面</span><span>基线</span><span>带经验</span>
    </div>
    {['字段说明完整', '省略字段说明'].map((label, index) => (
      <div key={label} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr',
        marginTop: sp(2), padding: `${sp(2)}px 0`, borderTop: `2px solid ${bench.steel}`,
        opacity: index ? arrive(progress(time, .28, .44)) : 1, fontWeight: 850 }}>
        <span>{label}</span>
        <span style={{ color: index ? ink.red : bench.recess }}>{index && !revealSparse ? '待核对' : index ? '10 / 15' : '15 / 15'}</span>
        <span style={{ color: ink.blue }}>{index && !revealSparse ? '待核对' : '15 / 15'}</span>
      </div>
    ))}
  </div>
);

export const HarnessEvidence: React.FC<{
  scene: EvidenceScene; time: number; from?: number; src?: string; reduced?: boolean;
}> = ({ scene, time, from, src, reduced }) => {
  switch (scene) {
    case 'run':
      return <Stage title="在本机跑官方账本示例" label="Harness² · macOS 终端实录">
        <Asset file={full + 'native-run.mp4'} x={7} y={34} w={86} from={from} />
      </Stage>;
    case 'picked': {
      const verified = arrive(progress(time, .38, .38));
      return <Stage title="保留对得上原账的版本" label="官方账本 · 本机实录" light>
        <Asset file={full + 'candidate-total.mp4'} x={7} y={27} w={77} from={from} />
        <Lesson x={47} y={63} w={46} opacity={verified}>100.25 − 20.10 + 5.00 = 85.15</Lesson>
      </Stage>;
    }
    case 'archive':
      return <Stage title="第一题留下 EXPERIENCE.md" label="官方账本 · 本机实录">
        <Asset file={full + 'native-experience.mp4'} x={7} y={29} w={86} from={from} />
        <Lesson x={7} y={70} w={36}>正负两项都计入合计</Lesson>
      </Stage>;
    case 'transfer': {
      const sent = travel(progress(time, .70, 1.08));
      return <Stage title="同一句，进入第二题的编辑输入" label="官方账本 · 本机实录">
        <div style={{ ...position(7, 28, 86), ...eyebrow }}>第一份账 · 归档文件</div>
        <Asset file={handoff + 'archived.png'} x={7} y={33} w={86} />
        <div style={{ ...position(7, 61, 86), ...eyebrow }}>第二份账 · 编辑输入</div>
        <Asset file={full + 'native-copied-line.mp4'} x={7} y={66} w={86} from={from} />
        <Lesson x={8 + 49 * sent} y={46 + 29 * sent} w={36}>
          <Img src={staticFile(handoff + 'lesson.png')} style={{ display: 'block', width: '100%', mixBlendMode: 'multiply' }} />
        </Lesson>
      </Stage>;
    }
    case 'case':
      return <Stage title="到 10:15，WK-17 到底关没关？" label="DeepSeek · 原创合成工单题" light>
        <div style={{ ...position(7, 32, 86), fontSize: type.l, fontWeight: 850, color: ink.blue,
          borderBottom: `3px solid ${bench.rule}`, paddingBottom: sp(2) }}>WK-17
          <span style={{ color: ink.muted, marginLeft: sp(7) }}>10:15</span>
        </div>
        <Asset file={full + 'ticket-fields.png'} x={7} y={53} w={61}
          opacity={arrive(progress(time, .65, .40))} />
      </Stage>;
    case 'chat':
      return <Stage title="WK-17 · 先看群聊" label="DeepSeek · 原创合成工单题" light>
        <Asset file={full + 'ticket-chat.png'} x={7} y={28} w={86} />
      </Stage>;
    case 'verify': {
      const matched = time >= .88;
      return <Stage title="WK-17 · 原题和答案核对" label="DeepSeek · 原创合成工单题" light>
        <Asset file={full + (matched ? 'ticket-answer.png' : 'ticket-inbox.png')}
          x={7} y={28} w={86} height={505} />
        {matched && <Underline x={49} y={60.5} w={4} amount={arrive(progress(time, .92, .30))} />}
      </Stage>;
    }
    case 'takeaway': {
      const archived = travel(progress(time, .58, .72));
      return <Stage title="从核对过的 R7 提炼经验" label="WK-17 · 示例题" light>
        <Asset file={full + 'ticket-answer.png'} x={7} y={27} w={86} />
        <div style={{ ...position(8, 73, 84), borderTop: `3px solid ${bench.track}` }} />
        <Lesson x={8 + 46 * archived} y={62 + 7 * archived} w={35} opacity={arrive(progress(time, .28, .3))}>
          冻结经验 · 先分清申请和生效
        </Lesson>
      </Stage>;
    }
    case 'rule':
      return <Stage title="只认截止前真正生效的回执" label="DeepSeek · 冻结经验中文摘录" light>
        <Asset file={full + 'ticket-lesson.png'} x={7} y={23} w={70} />
        <RuleLines time={time} />
      </Stage>;
    case 'split': {
      const split = travel(progress(time, .35, .72));
      const paired = arrive(progress(time, .62, .50));
      return <Stage title="同样五题，分给同一个 DeepSeek" label="留出测试 · 每题跑三次" light>
        {[0, 1].map((lane) => <div key={lane} style={{
          ...position(7, 40 + 20 * split * lane, 86), display: 'grid', gridTemplateColumns: '1.4fr repeat(5, 1fr)',
          alignItems: 'center', borderTop: `3px solid ${bench.track}`, paddingTop: sp(2),
          fontSize: type.body, fontWeight: 850, opacity: lane ? paired : 1,
        }}>
          <span>{lane ? '带经验' : '基线'}</span>
          {taskIds.map((id, index) => <span key={id} style={{ color: ink.blue,
            opacity: arrive(progress(time, .04 * index, .25)) }}>{id}</span>)}
        </div>)}
        <Lesson x={7} y={73} w={37} opacity={arrive(progress(time, 1.65, .42))}>第二组额外收到同一条冻结经验</Lesson>
      </Stage>;
    }
    case 'scores':
      return <Stage title={reduced ? '省略字段说明，再用同一批题' : '字段说明完整时，两组都答对'} label="DeepSeek · 同一批五题，每组各 15 次" light>
        <Asset file={full + (reduced ? 'scores-sparse.png' : 'scores-full.png')} x={7} y={26} w={67} />
        <div style={{ ...position(77, 31, 16), fontSize: type.small, fontWeight: 800 }}>
          基线<div style={{ fontSize: type.m, color: ink.blue }}>{reduced ? '10 / 15' : '15 / 15'}</div>
          <br />带经验<div style={{ fontSize: type.m, color: ink.blue }}>15 / 15</div>
        </div>
      </Stage>;
    case 'receipts': {
      const compare = src?.endsWith('ticket-wrong-fields.png');
      return <Stage title={compare ? '模型选了 B3，实际生效的是 B2' : '截至 11:10，生效的是 B2'} label="SY-70 · 后台原回执" light>
        {compare && <Asset file={full + 'ticket-wrong-fields.png'} x={7} y={29} w={86} />}
        <Asset file={full + 'ticket-reopen-fields.png'} x={7} y={compare ? 53 : 31} w={86} />
        {compare && <>
          <Underline x={53} y={42} w={3} amount={arrive(progress(time, .14, .28))} />
          <Underline x={7.5} y={72.5} w={4} amount={arrive(progress(time, .27, .3))} />
        </>}
        <Underline x={7.5} y={compare ? 67.5 : 45.5} w={27} amount={arrive(progress(time, .68, .4))} />
        <Lesson x={7} y={compare ? 75 : 62} w={53} opacity={arrive(progress(time, .37, .38))}>B3 只是申请 · B2 在 11:06 已生效</Lesson>
      </Stage>;
    }
    case 'fit':
      return <Stage title="这条经验，什么时候值得用？" label="SY-70 · 后台原回执">
        <Asset file={full + 'ticket-reopen-fields.png'} x={7} y={31} w={86} />
        <Underline x={51} y={45.5} w={32} amount={arrive(progress(time, .15, .38))} />
        <Underline x={51} y={51} w={32} amount={arrive(progress(time, .48, .38))} />
        <Lesson x={7} y={61} w={77} opacity={arrive(progress(time, .43, .42))}>
          同一工单里，申请和已生效的回执混在一起
        </Lesson>
      </Stage>;
    case 'summary':
      return <Stage title="换一批题，检验旧经验有没有用" label="DeepSeek · 同一批五题，每组各 15 次" light>
        <ScoreRows time={time} revealSparse />
        <div style={{ ...position(7, 72, 85), ...eyebrow, color: ink.muted }}>状态和回执同时正确才计通过</div>
      </Stage>;
  }
};
