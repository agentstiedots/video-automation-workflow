import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';

export type T133Props = {
  src: string;
  /** 从哪一侧出血：卡片有一边贴边，另一边露出深色场 */
  side?: 'left' | 'right';
  /** 额外放大，裁掉截图四周的空白 */
  zoom?: number;
  caption?: string;
  /** 题目在上方还是一角的小标签 */
  kicker?: string;
};

/**
 * T133 · 截图出血卡
 *
 * 来源：FredTalk 黑底那条片里，凡是给真实界面，都不是「居中摆一张小图」——
 * 卡片一侧直接顶出画面，另一侧留深色场，圆角只给内侧两个角，投影压住底。
 * 观众读到的是「镜头贴在屏幕上」，不是「一张截图贴在 PPT 上」。
 */
export const T133BleedShot: React.FC<T133Props> = ({
  src,
  side = 'right',
  zoom = 1.04,
  caption,
  kicker,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const p = Math.min(1, Math.max(0, t / 0.62));
  const e = E.snap(p);

  // 出血侧：卡片有 62% 宽，一端贴边
  const w = 0.62;
  const off = (1 - w) * 100;

  return (
    <AbsoluteFill style={{ background: palette.bg, overflow: 'hidden' }}>
      {/* 背景一层压暗的同图，出血卡才有「场」 */}
      <AbsoluteFill style={{ opacity: 0.22 }}>
        <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(28px)' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'rgba(10,10,14,0.72)' }} />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: side === 'right' ? 'flex-start' : 'flex-end',
          padding: 0,
        }}
      >
        <div
          style={{
            position: 'absolute',
            [side]: `${side === 'right' ? off : 0}%`,
            top: '8%',
            width: `${w * 100}%`,
            height: '84%',
            opacity: fade(p),
            transform: `translateX(${(1 - e) * (side === 'right' ? -40 : 40)}px) scale(${1 + (1 - e) * 0.02})`,
            borderRadius: side === 'right' ? '0 26px 26px 0' : '26px 0 0 26px',
            overflow: 'hidden',
            border: `1px solid ${palette.hairline}`,
            boxShadow: '0 60px 140px rgba(0,0,0,0.7)',
            background: palette.screen,
          }}
        >
          <Img
            src={staticFile(src)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'top center',
              transform: `scale(${zoom})`,
            }}
          />
        </div>
      </AbsoluteFill>

      {kicker ? (
        <div
          style={{
            position: 'absolute',
            top: sp(7),
            [side === 'right' ? 'right' : 'left']: sp(8),
            opacity: fade(Math.min(1, Math.max(0, (t - 0.3) / 0.3))),
            fontFamily: font.mono,
            fontSize: type.micro,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: palette.accentSoft,
            textAlign: side === 'right' ? 'right' : 'left',
          }}
        >
          {kicker}
        </div>
      ) : null}

      {caption ? (
        <div
          style={{
            position: 'absolute',
            bottom: sp(8),
            [side === 'right' ? 'right' : 'left']: sp(8),
            maxWidth: '30%',
            opacity: fade(Math.min(1, Math.max(0, (t - 0.34) / 0.3))),
            fontFamily: font.sans,
            fontSize: type.s,
            lineHeight: 1.42,
            color: 'rgba(242,242,245,0.78)',
            textAlign: side === 'right' ? 'right' : 'left',
          }}
        >
          {caption}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const T133_LABEL = '截图出血卡';
export const T133_USE = ['evidence', 'screenshot', 'explain'];
export const T133_DESC = '真实截图一侧顶出画面、另一侧留深色场，圆角只给内侧；「镜头贴屏幕」而不是「贴一张图」';
