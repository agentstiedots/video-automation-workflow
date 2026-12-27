import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T139Props = {
  /** 一张「很长」的截图：网页整页、长表格、长日志都行 */
  src: string;
  /** 文件名/来源，显示在窗栏 */
  file?: string;
  /** 从哪开始滚（0 顶、1 底），默认 0.02 */
  from?: number;
  /** 滚到哪，默认 0.96 */
  to?: number;
  caption?: string;
};

/**
 * T139 · 长截图滚动
 *
 * 来源：FredTalk 黑底那条里给「整个页面/整个目录」的方式——不是缩到能装下，
 * 而是把长图塞进一个窗，**镜头从上往下走**，右侧一条滚动条跟着走。
 * 缩到装下什么都看不清；走一遍，观众既看到结构，也读到字。
 *
 * 实现：`objectFit: cover` + 动 `objectPosition` 的 y。不需要知道图有多高。
 */
export const T139ScrollShot: React.FC<T139Props> = ({
  src,
  file,
  from = 0.02,
  to = 0.96,
  caption,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;

  const pWin = Math.min(1, Math.max(0, t / 0.5));
  // 滚动用整段的 78%，最后 22% 停住让人读
  const pScroll = interpolate(
    frame,
    [fps * 0.45, Math.max(fps * 0.6, durationInFrames * 0.78)],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: E.inOut },
  );
  const posY = from + (to - from) * pScroll;

  return (
    <AbsoluteFill style={{ background: bg2(), padding: sp(8), display: 'flex', flexDirection: 'column', gap: sp(2.4) }}>
      <div
        style={{
          flex: 1,
          opacity: fade(pWin),
          transform: `translateY(${(1 - E.snap(pWin)) * 20}px)`,
          display: 'flex',
          borderRadius: 20,
          overflow: 'hidden',
          border: `1px solid ${palette.hairline}`,
          boxShadow: '0 44px 120px rgba(0,0,0,0.62)',
          background: palette.screen,
        }}
      >
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <Img
            src={staticFile(src)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: `50% ${(posY * 100).toFixed(2)}%`,
            }}
          />
        </div>

        {/* 右侧滚动条：只做指示，不抢画面 */}
        <div style={{ width: sp(2.2), background: 'rgba(255,255,255,0.05)', position: 'relative' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              height: '18%',
              top: `${(posY * 82).toFixed(2)}%`,
              background: palette.accent,
              opacity: 0.55,
              borderRadius: 999,
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: sp(2) }}>
        {file ? (
          <span style={{ fontFamily: font.mono, fontSize: type.micro, color: 'rgba(242,242,245,0.4)', letterSpacing: '0.06em' }}>
            {file}
          </span>
        ) : null}
        {caption ? (
          <span style={{ fontFamily: font.sans, fontSize: type.s, color: 'rgba(242,242,245,0.6)' }}>{caption}</span>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// T139 自带深色场（长截图多为浅色页面，垫深色才不刺眼）
function bg2() {
  return palette.bg;
}

export const T139_LABEL = '长截图滚动';
export const T139_USE = ['evidence', 'screenshot', 'longpage', 'explain'];
export const T139_DESC = '把一张很长的截图塞进窗里，镜头从上往下走，右侧进度条跟着；缩到装下会什么都看不清';
