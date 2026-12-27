import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { REGISTRY } from '@src/registry';
import { BackdropCtx } from '@src/components/_base';
import { palette } from '@src/kit';

/**
 * 单镜预览壳：给素材预览页用。
 *
 * 和成片里的 Episode 保持同一套结构（底 → 组件 → 窗口装帧），
 * 但去掉了全片底（一段键盘实拍）和 FilmOverlay——
 * 那两个是渲染期的全局层，在浏览器 Player 里会拖慢或报错。
 */
export const ShotFrame: React.FC<{
  component: string;
  props?: Record<string, unknown>;
  backdrop?: string | null;
  backdropBlur?: number;
  backdropDim?: number;
  frame?: boolean | null;
}> = ({ component, props = {}, backdrop, backdropBlur = 3, backdropDim = 0.55, frame }) => {
  const C = REGISTRY[component];
  const framed = frame ?? false;

  const body = !C ? (
    <AbsoluteFill style={{ background: palette.bg, color: palette.warn, alignItems: 'center', justifyContent: 'center', fontSize: 42, fontFamily: 'sans-serif' }}>
      缺组件 {component}
    </AbsoluteFill>
  ) : framed ? (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', height: '100%', transform: 'scale(0.78)', borderRadius: 22, overflow: 'hidden', border: `1px solid ${palette.hairline}` }}>
        <C {...props} />
      </div>
    </AbsoluteFill>
  ) : (
    <C {...props} />
  );

  return (
    <AbsoluteFill style={{ background: palette.bg }}>
      {backdrop ? (
        <AbsoluteFill>
          <AbsoluteFill style={{ transform: 'scale(1.18)', filter: `blur(${backdropBlur}px) saturate(1.25) brightness(0.9)` }}>
            <Img src={staticFile(backdrop)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </AbsoluteFill>
          <AbsoluteFill style={{ background: `rgba(10,10,14,${backdropDim})` }} />
        </AbsoluteFill>
      ) : null}
      <BackdropCtx.Provider value={backdrop ? { src: backdrop, blur: backdropBlur, dim: backdropDim } : null}>
        {body}
      </BackdropCtx.Provider>
    </AbsoluteFill>
  );
};
