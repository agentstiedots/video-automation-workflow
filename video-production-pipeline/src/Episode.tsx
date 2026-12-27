import React from 'react';
import { AbsoluteFill, Audio, getStaticFiles, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { TransitionSeries, linearTiming, type TransitionPresentation, type TransitionPresentationComponentProps } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { pushCut } from '@remotion/transitions/push-cut';
import { crossZoom } from '@remotion/transitions/cross-zoom';
import { REGISTRY } from './registry';
import { SceneCamera } from './components/SceneCamera';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { Backdrop } from './Backdrop';
import { FilmOverlay, Handheld } from './components/FilmLook';
import { BackdropCtx } from './components/_base';
import { font, palette, sp } from './kit';
import { softEdge, travel } from './fred/choreography';

export type Subtitle = { start: number; end: number; text: string };

export type Segment = {
  id: string;
  start: number;
  end: number;
  component: string;
  sourceKind?: 'recording';
  props?: Record<string, unknown>;
  /** 装进窗口（纸白文档、录屏）。不给就看 FRAMED 名单 */
  frame?: boolean;
  /** 跳过摄影机层：组件自己带运镜（推镜/箭头/录屏），再推一次会抖 */
  still?: boolean;
  /** 暗角强度。纸白/录屏镜头要压到 0–0.08，压深了白底会发脏 */
  vignette?: number;
  /**
   * 本镜的「真材料底」：一张真实截图铺在组件下面（压暗 + 微虚化）。
   * 用来治「纯文字浮在黑底上像 PPT」——数字的出处就铺在数字底下。
   */
  backdrop?: string;
  /** 虚化强度，默认 3（语法还看得见，但不抢前景） */
  backdropBlur?: number;
  /** 压暗程度，0.5 还能读出字，0.75 只剩肌理 */
  backdropDim?: number;
};

/** 转场配方按「期」定，不写死在渲染器里 */
export type Seams = {
  /** 硬切：不留转场帧，0 帧 */
  hard?: string[];
  /** 换气：fade 10 帧 */
  fade?: string[];
  /** 同一空间推近：crossZoom 14 帧 */
  zoom?: string[];
  /** 短转场叠在下一镜起点，维持旁白和所有段落起点。 */
  overlap?: Record<string, { frames: number; mode: 'dissolve' | 'edge' }>;
};

/** 全局特效层：这一期要什么、不要什么 */
export type Fx = {
  handheld?: boolean;
  cutFlash?: boolean;
  vignette?: boolean;
  grain?: number;
  stardust?: number;
  scanlines?: number;
  sweep?: boolean;
};

export type Manifest = {
  episode?: string;
  fps: number;
  typography?: 'pingfang';
  width?: number;
  height?: number;
  audio?: string;
  segments: Segment[];
  subtitles?: Subtitle[];
  /** 打开相机运动模糊（渲染时间约 ×6，平时关着迭代） */
  motionBlur?: boolean;
  seams?: Seams;
  fx?: Fx;
};

/** 字幕：白字 + 半透明黑底框，盒子跟文字宽度走 */
const Subtitles: React.FC<{ subs: Subtitle[]; fps: number }> = ({ subs, fps }) => {
  const frame = useCurrentFrame();
  const t = frame / fps;
  const current = subs.find((s) => t >= s.start && t < s.end);
  if (!current) return null;

  const local = (t - current.start) * fps;
  const tail = (current.end - t) * fps;
  const opacity = Math.min(1, local / 4, tail / 4);

  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: sp(7) }}>
      <div
        style={{
          opacity,
          maxWidth: '82%',
          padding: `${sp(1.5)}px ${sp(3)}px`,
          background: 'rgba(0,0,0,0.62)',
          borderRadius: 14,
          color: '#FFFFFF',
          fontFamily: font.sans,
          fontSize: 40,
          fontWeight: 600,
          lineHeight: 1.38,
          textAlign: 'center',
          letterSpacing: '0.01em',
        }}
      >
        {current.text}
      </div>
    </AbsoluteFill>
  );
};

/**
 * 段内运动：每镜一个主动作
 *
 * 调研规则：每镜一个主动作；推近落点必须是按钮/数字/代码行。
 * 1 → 1.032，0.7 秒到位后停住，不全程慢漂。
 */
const Motion: React.FC<{ kind?: 'push' | 'pull' | 'still'; children: React.ReactNode }> = ({
  kind = 'push',
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  if (kind === 'still') return <AbsoluteFill>{children}</AbsoluteFill>;

  const k = Math.min(1, Math.max(0, (t - 0.15) / 0.7));
  const eased = k * k * (3 - 2 * k);
  const scale = kind === 'push' ? 1 + 0.032 * eased : 1.032 - 0.032 * eased;

  return <AbsoluteFill style={{ transform: `scale(${scale})` }}>{children}</AbsoluteFill>;
};

/**
 * 转场配方
 *
 * 调研：70–80% 硬切 + 3 个软转场。但硬切不能用"静帧对静帧"，
 * 要用 pushCut —— 两端 punch-in + 11 帧微闪，切点藏进运动里。
 *
 * - 章节缝（换气）：fade 10 帧
 * - 普通硬切：pushCut 11 帧（这是"高级硬切"的关键）
 * - 同空间推近：crossZoom 14 帧
 */
type TransitionSpec = {
  frames: number;
  render: (key: string) => React.JSX.Element;
};

const transitionSpec = <P extends Record<string, unknown>>(
  presentation: TransitionPresentation<P>, frames: number, eased = false,
): TransitionSpec => ({
  frames,
  render: key => <TransitionSeries.Transition key={key} presentation={presentation}
    timing={linearTiming({ durationInFrames: frames, ...(eased ? { easing: travel } : {}) })} />,
});

const Edge: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({
  children, presentationDirection, presentationProgress,
}) => (
  <AbsoluteFill style={{
    maskImage: presentationDirection === 'entering' ? softEdge(presentationProgress) : undefined,
  }}>{children}</AbsoluteFill>
);
const edgePresentation = { component: Edge, props: {} };

const DEFAULT_SEAMS: Required<Seams> = { hard: [], fade: [], zoom: [], overlap: {} };

const transitionFor = (fromId: string, seams: Required<Seams>): TransitionSpec | null => {
  // 真·硬切：不留转场帧。用在「同一件事的连续两拍」之间，
  // 夹一个转场观众会以为换话题了。
  if (seams.hard.includes(fromId)) return null;
  const overlap = seams.overlap[fromId];
  if (overlap) return overlap.mode === 'edge'
    ? transitionSpec(edgePresentation, overlap.frames, true)
    : transitionSpec(fade(), overlap.frames, true);
  if (seams.fade.includes(fromId)) return transitionSpec(fade(), 10);
  if (seams.zoom.includes(fromId)) return transitionSpec(crossZoom({}), 14);
  // 普通硬切：punch-in + 微闪，11 帧
  return transitionSpec(pushCut({
    cutProgress: 0.45,
    outgoingScale: 1.06,
    incomingStartScale: 0.96,
    incomingEndScale: 1,
    flashColor: '#FFFFFF',
    flashOpacity: 0.12,
    flashFrames: 4,
  }), 11);
};

/** 计算所有转场占掉的额外帧数，用来对齐音轨 */
export const totalTransitionFrames = (segs: Segment[], seams?: Seams): number => {
  const sm = { ...DEFAULT_SEAMS, ...(seams ?? {}) };
  let n = 0;
  for (let i = 0; i < segs.length - 1; i++) {
    n += transitionFor(segs[i].id, sm)?.frames ?? 0;
  }
  return n;
};

/**
 * 小组件放大倍数：T05（终端）/ T10（代码 diff）/ T24（立体柱）按「嵌在页面里」的尺寸设计，
 * 单独当一镜时字小到读不清。1 = 不放大。
 */
// T71 的地表是满宽布局，一放大就裁掉首尾（实测 1.15 就把「问：」和第 1 列切了），所以不放大
const ZOOM: Record<string, number> = { T05: 1.38, T10: 1.3 };

/** 满屏铺开的截图类组件：在深色片里直接铺满会刺眼，统一装进窗口 */
const FRAMED = new Set(['T18', 'T19', 'T20', 'T21', 'T105', 'T106', 'T124', 'T22', 'T126']);

export const Episode: React.FC<{ manifest: Manifest }> = ({ manifest }) => {
  const { fps, width: vw, height: vh } = useVideoConfig();
  const segs = manifest?.segments ?? [];
  // 运动模糊按镜头叠采样，实测把渲染时间从 3.5 分钟拉到 22 分钟（约 6 倍）。
  // 所以做成开关：平时迭代关掉，出终版再打开。
  const blurOn = manifest?.motionBlur === true;
  const seams = { ...DEFAULT_SEAMS, ...(manifest?.seams ?? {}) };
  const fx = manifest?.fx ?? {};
  const keyboardBroll = 'video/broll-keyboard.mp4';
  const hasKeyboardBroll = getStaticFiles().some(file => file.name === keyboardBroll);

  const timeline = (
    <TransitionSeries>
      {segs.map((s, i) => {
          const C = REGISTRY[s.component];
          const isFred = /^F\d{3}$/.test(s.component);
          const tr = i < segs.length - 1 ? transitionFor(s.id, seams) : null;
          // TransitionSeries 的总时长 = 各镜时长之和 − 各转场时长之和，
          // 所以每镜必须把「自己后面那个转场」的帧数补回来，否则画面会一路提前，
          // 到末尾比字幕快好几秒（17 个转场能吃掉 6–7 秒）。
          // 补上之后：第 i 镜完整可见的起点 = manifest 的 start，切点 = manifest 的 end。
          const frames = Math.max(1, Math.round((s.end - s.start) * fps) + (tr ? tr.frames : 0));

          // 每镜主动作：开场推、部分段拉、其余推
          // 段内运动交给 SceneCamera，这里只保留占位
          const motion: 'push' | 'pull' | 'still' = 'still';
          const framed = s.frame ?? FRAMED.has(s.component);
          const zoom = ZOOM[s.component] ?? 1;
          const props = isFred ? {
            ...s.props, segmentDuration: s.props?.choreography ? s.end - s.start : frames / fps,
          } : s.props;

          return [
            <TransitionSeries.Sequence key={s.id} durationInFrames={frames}>
              <SceneCamera
                push={0.045}
                origin="50% 46%"
                length={s.end - s.start}
                vignette={
                  s.vignette ?? (isFred ? 0 : undefined) ??
                  (s.component === 'T117' || s.id === 's01' || s.id === 's14' ? 0 : 0.14)
                }
                still={
                  // 录屏类镜头本身就在动，再放大只会重采样变糊；
                  // 组件自带运镜的（推镜/箭头）也不能再叠一层
                  s.still ?? (isFred ? true : undefined) ?? (s.component === 'T117' || s.id === 's01' || s.id === 's14')
                }
              >
              <Motion kind={motion}>
                <BackdropCtx.Provider
                  value={s.backdrop ? { src: s.backdrop, blur: s.backdropBlur, dim: s.backdropDim } : null}
                >
                {s.backdrop ? (
                  <AbsoluteFill>
                    <Backdrop src={s.backdrop} blur={s.backdropBlur ?? 3} dim={s.backdropDim ?? 0.55} behind={false} />
                  </AbsoluteFill>
                ) : null}
                {C ? (
                  framed ? (
                    // 窗口装裱：整块内容按原尺寸渲好，再整体缩小，内部布局不受影响
                    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
                      <div
                        style={{
                          width: vw,
                          height: vh,
                          transform: 'scale(0.78)',
                          borderRadius: 22,
                          overflow: 'hidden',
                          border: `1px solid ${palette.hairline}`,
                          boxShadow: '0 60px 140px rgba(0,0,0,0.66), 0 2px 0 rgba(255,255,255,0.06) inset',
                        }}
                      >
                        <C {...props} />
                      </div>
                    </AbsoluteFill>
                  ) : zoom === 1 ? (
                    <C {...props} />
                  ) : (
                    // 小组件放大：T05/T10/T24 是按「嵌在页面里」的尺寸设计的，
                    // 单独当一镜时字小到读不清。整体放大，内部比例不变。
                    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
                      <div style={{ width: vw, height: vh, transform: `scale(${zoom})` }}>
                        <C {...props} />
                      </div>
                    </AbsoluteFill>
                  )
                ) : (
                  <AbsoluteFill
                    style={{
                      background: palette.bg,
                      color: palette.warn,
                      fontFamily: font.sans,
                      fontSize: 48,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    缺组件：{s.component}
                  </AbsoluteFill>
                )}
                </BackdropCtx.Provider>
              </Motion>
              </SceneCamera>
            </TransitionSeries.Sequence>,
            tr?.render(`t-${s.id}`) ?? null,
          ];
        })}
    </TransitionSeries>
  );

  return (
    <AbsoluteFill className={manifest.typography === 'pingfang' ? 'episode-pingfang' : undefined}
      style={{ background: palette.bg }}>
      {manifest.typography === 'pingfang' && <style>{
        `.episode-pingfang, .episode-pingfang * {
          font-family: ${font.pingFang} !important;
          font-weight: ${font.regular} !important;
          font-synthesis: none;
        }`
      }</style>}
      {/* 真实世界的影子：底层放一段虚化的实机录像，纯色底立刻不平。
          注意：实机录像本身是平坦的浅色 UI，虚化压暗后只剩一片灰，
          要真做出"影子"得用实拍素材（桌面/窗外/屏幕反光）。 */}
      <Backdrop src={hasKeyboardBroll ? keyboardBroll : undefined} blur={30} dim={0.62} scale={1.15} />

      {manifest?.audio ? <Audio src={staticFile(manifest.audio)} /> : null}

      {/* 相机运动模糊：转场和推拉带一点拖影。
          "元素在动"和"镜头在动"的差别，一半在这一层。 */}
      {/* 全局特效栈：手持微动包住画面，颗粒/扫描线/扫光/快门闪叠在最上层 */}
      <Handheld amount={fx.handheld === false ? 0 : undefined}>
        {blurOn ? (
          <CameraMotionBlur shutterAngle={180} samples={2}>
            {timeline}
          </CameraMotionBlur>
        ) : (
          timeline
        )}
      </Handheld>

      {manifest.subtitles?.length ? <Subtitles subs={manifest.subtitles} fps={fps} /> : null}

      <FilmOverlay
        fx={fx}
        cuts={fx.cutFlash === false ? [] : segs.slice(0, -1).map((x) => x.end)}
        lightRanges={segs.filter((x) => FRAMED.has(x.component)).map((x) => [x.start, x.end] as [number, number])}
      />
    </AbsoluteFill>
  );
};
