import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * 全局特效栈（"幻灯片"与"成片"的分界线）
 *
 * 来自 motion-stack-director 的实测参数：手持微动 ≤4px / ≤0.12°、
 * 扫光 period 6–7.4s / peak 0.13–0.16、快门闪宽 0.05s / peak 0.4、
 * 颗粒与扫描线去数字感、星尘底纹一次生成复用。
 *
 * 拆成两半：
 *   Handheld    —— 包住画面内容，做极微推拉+倾斜（拿掉就"假"）
 *   FilmOverlay —— 叠在最上层：颗粒、扫描线、扫光、切点快门闪
 */

/** 手持微动：位移 ≤4px、旋转 ≤0.12°，看不出来在动，拿掉就假 */
export const Handheld: React.FC<{ children: React.ReactNode; amount?: number }> = ({
  children,
  amount = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // 三条不同频率的正弦叠加，避免机械感；总位移压在 4px 内
  const dx = (Math.sin(t * 0.71) * 1.7 + Math.sin(t * 1.93) * 0.9) * amount;
  const dy = (Math.cos(t * 0.53) * 1.4 + Math.sin(t * 1.37) * 0.7) * amount;
  const rot = Math.sin(t * 0.41) * 0.06 * amount;
  const scale = 1 + Math.sin(t * 0.29) * 0.0035 * amount;

  return (
    <AbsoluteFill
      style={{
        transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg) scale(${scale})`,
        // 微动会把边缘露出来，放大一点点兜住
        willChange: 'transform',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** 一次生成、反复复用的星尘底纹 */
const STARDUST =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600'%3E%3Cfilter id='s'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='1' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.9 0'/%3E%3C/filter%3E%3Crect width='600' height='600' filter='url(%23s)'/%3E%3C/svg%3E\")";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E\")";

export type FilmFx = {
  /** 颗粒强度，0 关 */
  grain?: number;
  /** 星尘底纹强度，0 关 */
  stardust?: number;
  /** 扫描线强度，0 关 */
  scanlines?: number;
  /** 扫光要不要走 */
  sweep?: boolean;
  vignette?: boolean;
};

export const FilmOverlay: React.FC<{
  /** 切点（秒）。到点给一记快门白闪 */
  cuts?: number[];
  /** 浅底镜头的区间（秒）。纸面上扫光会糊成白雾，这些区间要单独降档 */
  lightRanges?: [number, number][];
  /** 这一期开哪几层。不给就是老默认（全开），给了就按给的来 */
  fx?: FilmFx;
}> = ({ cuts = [], lightRanges = [], fx }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const lightScene = lightRanges.some(([a, b]) => t >= a && t < b);
  // 不给 fx 就是老默认：全开。给了就按给的来，0 表示这一层关掉。
  const grain = fx ? (fx.grain ?? 0.055) : 0.055;
  const stardust = fx ? (fx.stardust ?? 0.11) : 0.11;
  const scanlines = fx ? (fx.scanlines ?? 0.03) : 0.03;
  const sweepOn = fx ? fx.sweep !== false : true;

  // 扫光：光在走，period 6.8s
  const period = 6.8;
  const phase = (t % period) / period;
  const sweepX = interpolate(phase, [0, 1], [-45, 145]);
  const sweepPeak = lightScene ? 0.04 : 0.1;

  // 快门闪：切点 0.05s 宽，peak 0.4
  let flash = 0;
  for (const c of cuts) {
    const d = Math.abs(t - c);
    if (d < 0.05) flash = Math.max(flash, (1 - d / 0.05) * (lightScene ? 0.16 : 0.34));
  }

  // 颗粒每 2 帧换一次位置，避免死板（仍然确定性）
  const gx = (frame * 37) % 220;
  const gy = (frame * 61) % 220;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* 星尘底纹：只给一点点，压住纯黑的"塑料感" */}
      {stardust > 0 ? (
        <AbsoluteFill
          style={{
            backgroundImage: STARDUST,
            backgroundRepeat: 'repeat',
            opacity: lightScene ? stardust * 0.45 : stardust,
            mixBlendMode: 'screen',
          }}
        />
      ) : null}

      {/* 扫光：一条斜向光带缓慢掠过 */}
      {sweepOn ? (
        <AbsoluteFill
          style={{
            backgroundImage: `linear-gradient(102deg, rgba(255,255,255,0) 34%, rgba(255,255,255,${sweepPeak}) 50%, rgba(255,255,255,0) 66%)`,
            transform: `translateX(${sweepX}%)`,
            mixBlendMode: lightScene ? 'multiply' : 'screen',
          }}
        />
      ) : null}

      {/* 颗粒 */}
      <AbsoluteFill
        style={{
          backgroundImage: GRAIN,
          backgroundRepeat: 'repeat',
          backgroundPosition: `${gx}px ${gy}px`,
          opacity: lightScene ? grain * 0.64 : grain,
          mixBlendMode: 'overlay',
        }}
      />

      {/* 扫描线：1px 间隔 3px，几乎没有但去数字感 */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,0.55) 0px, rgba(255,255,255,0.55) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 3px)',
          opacity: lightScene ? scanlines * 0.4 : scanlines,
        }}
      />

      {/* 暗角：把视线收进中心 */}
      {fx?.vignette !== false && <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${lightScene ? 0.1 : 0.34}) 100%)`,
        }}
      />}

      {/* 切点快门闪 */}
      {flash > 0 ? <AbsoluteFill style={{ background: `rgba(255,255,255,${flash})` }} /> : null}
    </AbsoluteFill>
  );
};
