import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T130Props = {
  /** 真实截图：压在图下面的那张画面（论文、界面、文件都行） */
  src: string;
  /** 压在上面的那个大东西：一个数字，或一个词 */
  hero: string;
  /** 数字后面的单位/百分号，等大但淡一档 */
  unit?: string;
  /** 底下那句说明 */
  label?: string;
  /** 截图压多暗。0.55 还能看出内容，0.75 只剩肌理 */
  dim?: number;
};

/**
 * T130 · 大数字压图
 *
 * 来源：FredTalk 抖音片里的反复出现的一手 →「整屏只有一个巨大数字/单词，压在一张
 * 半透明的真实截图上面」（他们片里的 87 / 31,152 / 71 都是这个做法）。
 *
 * 为什么有用：纯数字单独一屏最像 PPT——没有任何真实材质。压在截图上是同一个数字，
 * 但观众看到「这数字是从这张图里来的」，信息密度和可信度一起上来。
 *
 * 动效照他们那套「砸入」：1.42 → 0.96 → 1.0，0.17 秒，带一记极轻的回弹；
 * 落定后完全停住，不加脉冲。
 */
export const T130HeroOverShot: React.FC<T130Props> = ({
  src,
  hero,
  unit,
  label,
  dim = 0.55,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bg } = useStageBackdrop();

  // 截图：极慢推近（1.02 → 1.0），落定即停
  const pImg = interpolate(frame, [0, fps * 0.8], [1, 0], {
    extrapolateRight: 'clamp',
    easing: E.out,
  });

  // 数字砸入：0–0.17s 走完 1.42 → 0.96，再用 0.12s 回到 1.0
  const t = frame / fps;
  const scale =
    t < 0.17
      ? 1.42 - (1.42 - 0.96) * E.snap(t / 0.17)
      : 0.96 + 0.04 * E.out(Math.min(1, (t - 0.17) / 0.12));
  const pText = Math.min(1, Math.max(0, t / 0.1));

  return (
    <AbsoluteFill style={{ background: bg, overflow: 'hidden' }}>
      {/* 底：真实截图，「出血」铺满，不是居中摆一张小图 */}
      <AbsoluteFill
        style={{
          transform: `scale(${1 + pImg * 0.02})`,
        }}
      >
        <Img
          src={staticFile(src)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }}
        />
      </AbsoluteFill>

      {/* 压暗 + 一层左侧渐深，让数字有底 */}
      <AbsoluteFill style={{ background: `rgba(10,10,14,${dim})` }} />
      <AbsoluteFill
        style={{
          background: 'linear-gradient(100deg, rgba(10,10,14,0.86) 0%, rgba(10,10,14,0.35) 52%, rgba(10,10,14,0.1) 100%)',
        }}
      />

      {/* 数字背后再垫一层软压暗：源图左侧有字的时候，靠这层把字压下去，而不是把整张图压死 */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(58% 46% at 22% 50%, rgba(10,10,14,0.94) 0%, rgba(10,10,14,0.72) 46%, rgba(10,10,14,0) 100%)',
        }}
      />

      <AbsoluteFill
        style={{
          padding: sp(10),
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
        }}
      >
        <div
          style={{
            transform: `scale(${scale})`,
            transformOrigin: 'left center',
            opacity: pText,
            display: 'flex',
            alignItems: 'baseline',
            gap: sp(1),
            fontFamily: font.sans,
            fontWeight: 720,
            fontSize: type.xl,
            lineHeight: 1,
            color: palette.ink,
            letterSpacing: '-0.02em',
          }}
        >
          <span>{hero}</span>
          {unit ? (
            <span style={{ fontSize: type.m, color: palette.accentSoft, fontWeight: 620 }}>{unit}</span>
          ) : null}
        </div>

        {label ? (
          <div
            style={{
              marginTop: sp(3),
              opacity: fade(Math.min(1, Math.max(0, (t - 0.22) / 0.16))),
              fontFamily: font.sans,
              fontSize: type.s,
              color: 'rgba(242,242,245,0.72)',
              maxWidth: '72%',
              lineHeight: 1.42,
            }}
          >
            {label}
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const T130_LABEL = '大数字压图';
export const T130_USE = ['data', 'hero', 'evidence', 'explain'];
export const T130_DESC = '真实截图铺满压暗，一个巨大数字/单词砸在上面；治「数字单独一屏像 PPT」';
