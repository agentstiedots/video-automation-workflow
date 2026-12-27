import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';

export type T136Props = {
  src: string;
  /** 指向的点，百分比（相对整张图） */
  x: number;
  y: number;
  text: string;
  /** 卡片放在目标点的哪一侧 */
  side?: 'left' | 'right';
  /** 截图压暗程度 */
  dim?: number;
};

/**
 * T136 · 气泡指向卡
 *
 * 来源：FredTalk 白底那条片里，凡是「解释某个界面上的东西」，都不是箭头，
 * 而是一张**带小三角指过去的气泡卡**——像漫画里的对话框。三角尖精确落在目标上，
 * 卡片本体留在空白处，贴着目标。
 *
 * 动效：卡片从目标点附近「弹」出来（缩放 0.86 → 1，带一点过冲），
 * 三角先出现，卡身跟着展开；落定后停住。
 */
export const T136PointerCard: React.FC<T136Props> = ({ src, x, y, text, side = 'right', dim = 0.5 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pCard = Math.min(1, Math.max(0, (t - 0.16) / 0.34));
  const e = E.snap(pCard);
  const overshoot = 0.86 + 0.14 * e + Math.sin(Math.PI * e) * 0.05;

  const cardW = 34; // %
  const left = side === 'right' ? Math.min(96 - cardW, x + 8) : Math.max(2, x - 8 - cardW);

  return (
    <AbsoluteFill style={{ background: palette.screen, overflow: 'hidden' }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }} />
      <AbsoluteFill style={{ background: `rgba(10,10,14,${dim})` }} />

      {/* 目标点：一圈极淡的光点，不抢卡片 */}
      <div
        style={{
          position: 'absolute',
          left: `${x}%`,
          top: `${y}%`,
          width: 18,
          height: 18,
          marginLeft: -9,
          marginTop: -9,
          borderRadius: 9,
          background: palette.accent,
          opacity: fade(Math.min(1, Math.max(0, t / 0.3))) * 0.9,
          boxShadow: `0 0 0 ${sp(1.2)}px rgba(99,91,255,0.22)`,
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: `${left}%`,
          top: `${Math.min(72, Math.max(6, y - 6))}%`,
          width: `${cardW}%`,
          transform: `scale(${overshoot})`,
          transformOrigin: side === 'right' ? 'left center' : 'right center',
          opacity: fade(pCard),
        }}
      >
        {/* 三角：贴在卡片朝目标的那一侧 */}
        <div
          style={{
            position: 'absolute',
            top: '42%',
            [side === 'right' ? 'left' : 'right']: -sp(1.8),
            width: 0,
            height: 0,
            borderTop: `${sp(1.8)}px solid transparent`,
            borderBottom: `${sp(1.8)}px solid transparent`,
            [side === 'right' ? 'borderRight' : 'borderLeft']: `${sp(1.8)}px solid ${palette.paperWarm}`,
          }}
        />
        <div
          style={{
            background: palette.paperWarm,
            borderRadius: 22,
            padding: `${sp(2.6)}px ${sp(3)}px`,
            boxShadow: '0 26px 70px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ fontFamily: font.sans, fontSize: type.s, lineHeight: 1.48, color: palette.inkDark, fontWeight: 560 }}>
            {text}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const T136_LABEL = '气泡指向卡';
export const T136_USE = ['annotation', 'explain', 'screenshot'];
export const T136_DESC = '真实截图压暗，一张带小三角的纸白气泡卡弹出来指向某一点，像漫画对话框';
