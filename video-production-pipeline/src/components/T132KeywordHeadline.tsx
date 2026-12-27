import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T132Props = {
  /** 主句。用 `{}` 包住的那个词会被染成强调色 */
  text: string;
  /** 句首的小标签，可省 */
  kicker?: string;
  /** 底下那行小字，可省 */
  sub?: string;
  /** 对齐方式，默认居中（FredTalk 的标题几乎都是居中） */
  align?: 'center' | 'left';
};

/**
 * T132 · 关键词大字
 *
 * 来源：FredTalk 抖音片里几乎每一段开头都是同一招——一整句黑字，只把其中一个词
 * （动词或结果）染成紫：「把过程**展开**」「只给 AI **两样东西**」「按句子**选画面**」。
 *
 * 为什么有用：整句同色的时候，观众得自己判断哪个词是重点；染一个词，
 * 就等于替观众划了重点，视线有落点。这是治「一屏字没有主次」最便宜的办法。
 *
 * 动效：整句从下浮 14px 进来，强调词晚 4 帧由灰转紫（不是一起变），
 * 小字最后 6 帧跟进；之后停住。
 */
const parse = (text: string) => {
  const m = text.match(/^(.*?)\{(.+?)\}(.*)$/s);
  if (!m) return { head: text, accent: '', tail: '' };
  return { head: m[1], accent: m[2], tail: m[3] };
};

export const T132KeywordHeadline: React.FC<T132Props> = ({
  text,
  kicker,
  sub,
  align = 'center',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bg } = useStageBackdrop();

  const { head, accent, tail } = parse(text);
  const t = frame / fps;

  const pLine = Math.min(1, Math.max(0, t / 0.42));
  const eLine = E.snap(pLine);
  // 强调词：整句进来之后再把颜色推上去
  const pAccent = Math.min(1, Math.max(0, (t - 0.18) / 0.3));
  const pSub = Math.min(1, Math.max(0, (t - 0.3) / 0.28));
  const pKicker = Math.min(1, Math.max(0, t / 0.3));

  const centered = align === 'center';
  // 长句自动降一档字号，避免最后两个字单独掉到第二行
  const chars = (head + accent + tail).replace(/[\s{}「」]/g, '').length;
  const size = chars > 13 ? type.m : chars > 9 ? type.l : type.xl;

  return (
    <AbsoluteFill
      style={{
        background: bg,
        padding: sp(11),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: centered ? 'center' : 'flex-start',
        textAlign: centered ? 'center' : 'left',
        gap: sp(3),
      }}
    >
      {kicker ? (
        <div
          style={{
            opacity: fade(pKicker),
            fontFamily: font.mono,
            fontSize: type.micro,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: palette.accentSoft,
          }}
        >
          {kicker}
        </div>
      ) : null}

      <div
        style={{
          opacity: fade(pLine),
          transform: `translateY(${(1 - eLine) * 14}px)`,
          fontFamily: font.sans,
          fontSize: size,
          fontWeight: 700,
          lineHeight: 1.22,
          letterSpacing: '-0.02em',
          color: palette.ink,
          maxWidth: '86%',
        }}
      >
        <span>{head}</span>
        {accent ? (
          <span
            style={{
              color: pAccent > 0.02 ? palette.accent : 'rgba(242,242,245,0.55)',
              // 由灰到紫，颜色插值走 rgb，避免中途发脏
              transition: 'none',
              filter: `blur(${(1 - pAccent) * 0.6}px)`,
            }}
          >
            {accent}
          </span>
        ) : null}
        <span>{tail}</span>
      </div>

      {sub ? (
        <div
          style={{
            opacity: fade(pSub),
            transform: `translateY(${(1 - pSub) * 10}px)`,
            fontFamily: font.sans,
            fontSize: type.s,
            color: 'rgba(242,242,245,0.58)',
            maxWidth: '76%',
            lineHeight: 1.45,
          }}
        >
          {sub}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const T132_LABEL = '关键词大字';
export const T132_USE = ['opening', 'section', 'explain', 'title'];
export const T132_DESC = '一整句大字，只把 {} 里的那个词染成强调色；替观众划重点，最便宜的主次';
