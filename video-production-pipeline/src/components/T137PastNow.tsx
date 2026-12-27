import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T137Props = {
  pastLabel?: string;
  pastText: string;
  nowLabel?: string;
  nowText: string;
  /** 底下那句小结，可省 */
  verdict?: string;
};

/**
 * T137 · 过去现在
 *
 * 来源：FredTalk 白底那条的收尾对比——左边一张灰白、细边框的普通卡片写「生成画面」，
 * 右边一颗黑色实心胶囊写「虚拟 IP 知识口播视频」。同样的字号，靠**材质**区分新旧：
 * 灰盒 = 过去，黑胶囊 = 现在。不用颜色，也不用箭头图。
 *
 * 动效：先是左边灰盒（0.35s），右边黑胶囊**从灰盒里长出来**（缩放 0.9 → 1），
 * 最后落一句小结。黑胶囊比灰盒宽，视觉上就完成了「升级」。
 */
export const T137PastNow: React.FC<T137Props> = ({
  pastLabel = '过去',
  pastText,
  nowLabel = '现在',
  nowText,
  verdict,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bg } = useStageBackdrop();
  const t = frame / fps;

  const pPast = Math.min(1, Math.max(0, (t - 0.05) / 0.4));
  const pNow = Math.min(1, Math.max(0, (t - 0.42) / 0.38));
  const pVerdict = Math.min(1, Math.max(0, (t - 0.78) / 0.3));

  return (
    <AbsoluteFill
      style={{
        background: bg,
        padding: sp(11),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: sp(6),
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: sp(6) }}>
        <div style={{ opacity: fade(pPast), transform: `translateY(${(1 - E.snap(pPast)) * 14}px)`, textAlign: 'center' }}>
          <div style={{ fontFamily: font.mono, fontSize: type.micro, letterSpacing: '0.18em', color: 'rgba(242,242,245,0.4)', marginBottom: sp(1.6) }}>
            {pastLabel}
          </div>
          <div
            style={{
              padding: `${sp(2.4)}px ${sp(5)}px`,
              borderRadius: 18,
              border: '1px solid rgba(255,255,255,0.16)',
              background: 'rgba(255,255,255,0.04)',
              fontFamily: font.sans,
              fontSize: type.s,
              color: 'rgba(242,242,245,0.5)',
            }}
          >
            {pastText}
          </div>
        </div>

        <div style={{ opacity: fade(pNow) * 0.5, fontFamily: font.mono, fontSize: type.s, color: 'rgba(242,242,245,0.28)' }}>→</div>

        <div style={{ opacity: fade(pNow), transform: `scale(${0.9 + 0.1 * E.snap(pNow)})`, textAlign: 'center' }}>
          <div style={{ fontFamily: font.mono, fontSize: type.micro, letterSpacing: '0.18em', color: palette.accentSoft, marginBottom: sp(1.6) }}>
            {nowLabel}
          </div>
          <div
            style={{
              padding: `${sp(2.6)}px ${sp(6)}px`,
              borderRadius: 999,
              background: palette.ink,
              fontFamily: font.sans,
              fontSize: type.m,
              fontWeight: 680,
              color: palette.inkDark,
              letterSpacing: '-0.01em',
            }}
          >
            {nowText}
          </div>
        </div>
      </div>

      {verdict ? (
        <div
          style={{
            opacity: fade(pVerdict),
            transform: `translateY(${(1 - pVerdict) * 8}px)`,
            fontFamily: font.sans,
            fontSize: type.s,
            color: 'rgba(242,242,245,0.55)',
          }}
        >
          {verdict}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const T137_LABEL = '过去现在';
export const T137_USE = ['contrast', 'before-after', 'explain'];
export const T137_DESC = '左灰盒「过去」、右黑胶囊「现在」，同字号靠材质分新旧；黑胶囊从灰盒里长出来';
