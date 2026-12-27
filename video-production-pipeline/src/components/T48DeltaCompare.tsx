import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { fade, font, palette, riseIn, sp, springIn, type } from '../kit';
import { Panel } from './_base';

export type T48Props = {
  before: { label: string; value: number };
  after: { label: string; value: number };
  unit?: string;
  title?: string;
};

/**
 * 逐位滚动：只有真正变了的数位才滚，没变的位一动不动。
 * 12 → 15：十位不动，个位从 2 滚到 5。
 * （FredTalk 的 T14c 就是这条：数字逐位滚动，旧值划掉，差额亮出）
 */
const DigitRoll: React.FC<{ from: number; to: number; p: number; size: number; color: string }> = ({
  from,
  to,
  p,
  size,
  color,
}) => {
  const n = String(to).length;
  const a = String(from).padStart(n, ' ').split('');
  const b = String(to).padStart(n, ' ').split('');
  const k = Math.min(1, Math.max(0, p));
  const e = 1 - Math.pow(1 - k, 3);

  return (
    <div style={{ display: 'flex', fontFamily: font.sans, fontSize: size, fontWeight: 720, color }}>
      {b.map((ch, i) => {
        if (a[i] === ch) return <span key={i}>{ch}</span>;
        // 变了的位：旧数字向上走、新数字从下面顶上来。一列两格，位移 0 → -1 格。
        return (
          <span
            key={i}
            style={{ display: 'inline-block', height: size * 1.16, overflow: 'hidden', lineHeight: `${size * 1.16}px` }}
          >
            <span style={{ display: 'block', transform: `translateY(${-e * size * 1.16}px)` }}>
              <span style={{ display: 'block', height: size * 1.16, lineHeight: `${size * 1.16}px` }}>{a[i]}</span>
              <span style={{ display: 'block', height: size * 1.16, lineHeight: `${size * 1.16}px` }}>{ch}</span>
            </span>
          </span>
        );
      })}
    </div>
  );
};

/**
 * T48 · 变化对比
 * 用途：改之前 / 改之后——把差值做成主角
 * 画面：两个数字并排，中间一个箭头，箭头带差值标签，增长用绿、下降用红
 */
export const T48DeltaCompare: React.FC<T48Props> = ({ before, after, unit = '', title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pA = springIn(frame, fps, 2, 20);
  const pArrow = springIn(frame, fps, 14, 18);
  const pB = springIn(frame, fps, 18, 20);

  const delta = after.value - before.value;
  const up = delta >= 0;
  const pct = before.value ? Math.round((delta / before.value) * 100) : 0;
  const color = up ? palette.ok : palette.danger;

  return (
    <Panel title={title} gap={4}>
      <div style={{ display: 'flex', alignItems: 'center', gap: sp(6) }}>
        <div style={{ opacity: fade(pA) }}>
          <div style={{ fontFamily: font.sans, fontSize: type.l, fontWeight: 660, color: 'rgba(255,255,255,0.45)', textDecoration: 'line-through' }}>
            {before.value}
            {unit}
          </div>
          <div style={{ fontFamily: font.sans, fontSize: type.small, color: 'rgba(255,255,255,0.35)' }}>
            {before.label}
          </div>
        </div>

        <div style={{ opacity: fade(pArrow), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: sp(1) }}>
          <div style={{ fontFamily: font.mono, fontSize: type.s, fontWeight: 700, color }}>
            {up ? '+' : ''}
            {pct}%
          </div>
          <div style={{ width: sp(10), height: 3, background: color, borderRadius: 2 }} />
          <div style={{ fontFamily: font.sans, fontSize: type.micro, color: 'rgba(255,255,255,0.4)' }}>
            变化
          </div>
        </div>

        <div style={{ ...riseIn(pB, 14), opacity: fade(pB) }}>
          <div style={{ display: 'flex', alignItems: 'baseline', color: palette.ink }}>
            <DigitRoll from={before.value} to={after.value} p={pB} size={type.l} color={palette.ink} />
            {unit ? <span style={{ fontFamily: font.sans, fontSize: type.l, fontWeight: 720 }}>{unit}</span> : null}
          </div>
          <div style={{ fontFamily: font.sans, fontSize: type.small, color: 'rgba(255,255,255,0.55)' }}>
            {after.label}
          </div>
        </div>
      </div>
    </Panel>
  );
};

export const T48_LABEL = '变化对比';
export const T48_USE = ['data', 'before-after', 'improve'];
export const T48_DESC = '改前数字划掉，箭头标出涨幅，改后数字逐位滚到位；涨幅用绿、下降用红';
