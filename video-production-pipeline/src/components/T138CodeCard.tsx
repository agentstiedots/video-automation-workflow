import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T138Props = {
  /** 文件名，显示在窗栏 */
  file: string;
  lines: string[];
  /** 要打亮的行（0 起） */
  highlight?: number[];
  /** 底部一句结论 */
  caption?: string;
};

/**
 * T138 · 源码卡
 *
 * 来源：FredTalk 黑底那条里给源码的方式——一张深色窗，左上角文件名，
 * 行号在左，**只把要知道的那一行提亮**，其余压下去。不是整段代码糊上去。
 *
 * 动效：窗落下 → 行号先出（像编辑器加载）→ 高亮行等到台词说到时，
 * 左侧滑进一条强调色边 + 底色变亮；其余行同时压到 0.35。
 */
export const T138CodeCard: React.FC<T138Props> = ({ file, lines, highlight = [], caption }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bg } = useStageBackdrop();
  const t = frame / fps;

  const pWin = Math.min(1, Math.max(0, t / 0.5));
  const pHl = Math.min(1, Math.max(0, (t - 0.5) / 0.3));
  const hasHl = highlight.length > 0;

  return (
    <AbsoluteFill style={{ background: bg, padding: sp(9), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: sp(3) }}>
      <div
        style={{
          opacity: fade(pWin),
          transform: `translateY(${(1 - E.snap(pWin)) * 22}px)`,
          borderRadius: 18,
          overflow: 'hidden',
          border: `1px solid ${palette.hairline}`,
          background: palette.screen,
          boxShadow: '0 40px 110px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: sp(1), padding: `${sp(1.6)}px ${sp(2.4)}px`, borderBottom: `1px solid ${palette.hairline}` }}>
          <span style={{ width: 11, height: 11, borderRadius: 6, background: palette.windowDot[0] }} />
          <span style={{ width: 11, height: 11, borderRadius: 6, background: palette.windowDot[1] }} />
          <span style={{ width: 11, height: 11, borderRadius: 6, background: palette.windowDot[2] }} />
          <span style={{ marginLeft: sp(1.6), fontFamily: font.mono, fontSize: type.micro, color: 'rgba(242,242,245,0.45)' }}>{file}</span>
        </div>

        <div style={{ padding: `${sp(2)}px 0`, fontFamily: font.mono, fontSize: type.micro + 6, lineHeight: 1.72, overflow: 'hidden' }}>
          {lines.map((l, i) => {
            const on = highlight.includes(i);
            const pRow = Math.min(1, Math.max(0, (t - 0.16 - i * 0.035) / 0.28));
            const dimd = hasHl && !on ? 0.35 : 1;
            return (
              <div
                key={i}
                style={{
                  display: 'flex',
                  opacity: fade(pRow) * dimd,
                  background: on ? `rgba(99,91,255,${0.16 * pHl})` : 'transparent',
                  borderLeft: on ? `3px solid rgba(99,91,255,${pHl})` : '3px solid transparent',
                  padding: `0 ${sp(2.4)}px`,
                }}
              >
                <span style={{ width: sp(4.5), color: 'rgba(242,242,245,0.22)', textAlign: 'right', paddingRight: sp(1.6) }}>
                  {i + 1}
                </span>
                <span style={{ color: on ? palette.ink : 'rgba(242,242,245,0.6)', whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l}</span>
              </div>
            );
          })}
        </div>
      </div>

      {caption ? (
        <div style={{ opacity: fade(Math.min(1, Math.max(0, (t - 0.62) / 0.3))), fontFamily: font.sans, fontSize: type.s, color: 'rgba(242,242,245,0.55)', paddingLeft: sp(1) }}>
          {caption}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const T138_LABEL = '源码卡';
export const T138_USE = ['code', 'evidence', 'explain'];
export const T138_DESC = '深色窗 + 行号 + 文件名，只提亮要知道的那几行，其余压到 0.35';
