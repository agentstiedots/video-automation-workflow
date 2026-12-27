import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T134Props = {
  /** 当前第几段，0 起 */
  index: number;
  total: number;
  /** 这一段的名字 */
  label: string;
  /** 段落的副标题，可省 */
  sub?: string;
};

/**
 * T134 · 章节进度
 *
 * 来源：FredTalk 片段右侧那条竖着的圆角进度轨——一格一段，走到哪一段哪一格亮，
 * 上下箭头提示还有前后。它的作用是让观众随时知道「我在第几段」，
 * 一条 3 分钟以上的片子尤其需要。
 */
export const T134ChapterRail: React.FC<T134Props> = ({ index, total, label, sub }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bg } = useStageBackdrop();
  const t = frame / fps;

  const pNum = Math.min(1, Math.max(0, t / 0.4));
  const pLabel = Math.min(1, Math.max(0, (t - 0.12) / 0.35));

  return (
    <AbsoluteFill style={{ background: bg, padding: sp(11), display: 'flex', flexDirection: 'row', alignItems: 'center', gap: sp(10) }}>
      <div style={{ flex: 1 }}>
        <div
          style={{
            opacity: fade(pNum),
            transform: `translateY(${(1 - E.snap(pNum)) * 16}px)`,
            fontFamily: font.mono,
            fontSize: type.xl,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: palette.accent,
            lineHeight: 1,
          }}
        >
          {String(index + 1).padStart(2, '0')}
        </div>
        <div
          style={{
            marginTop: sp(2),
            opacity: fade(pLabel),
            transform: `translateY(${(1 - E.snap(pLabel)) * 12}px)`,
            fontFamily: font.sans,
            fontSize: type.m,
            fontWeight: 660,
            color: palette.ink,
            lineHeight: 1.24,
          }}
        >
          {label}
        </div>
        {sub ? (
          <div style={{ marginTop: sp(1.6), opacity: fade(pLabel), fontFamily: font.sans, fontSize: type.s, color: 'rgba(242,242,245,0.55)' }}>
            {sub}
          </div>
        ) : null}
      </div>

      {/* 右侧进度轨：一格一段，当前格填满 */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: sp(1.2), width: sp(9) }}>
        {Array.from({ length: total }).map((_, i) => {
          const on = i <= index;
          const cur = i === index;
          const pSeg = Math.min(1, Math.max(0, (t - 0.08 - i * 0.03) / 0.24));
          return (
            <div
              key={i}
              style={{
                width: sp(1.6),
                height: sp(3.4),
                borderRadius: 999,
                background: on ? palette.accent : 'rgba(255,255,255,0.14)',
                opacity: on ? 0.35 + 0.65 * pSeg : 1,
                outline: cur ? `2px solid rgba(99,91,255,0.5)` : 'none',
                outlineOffset: sp(0.45),
                transform: cur ? `scaleX(1.35)` : 'none',
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const T134_LABEL = '章节进度';
export const T134_USE = ['chapter', 'structure', 'nav', 'longform'];
export const T134_DESC = '左边大章节号 + 标题，右边一条竖向进度轨，走到哪段亮到哪格';
