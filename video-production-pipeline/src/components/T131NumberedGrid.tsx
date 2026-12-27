import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T131Props = {
  /** 一行标题，右上或左上；可省 */
  title?: string;
  items: { text: string; sub?: string }[];
  /** 哪一格要被点亮（0 起）。不给就都不亮 */
  accentIndex?: number;
  /** 每格之间错开多少帧，默认 6（≈200ms，看着像一条条点名） */
  stagger?: number;
  /** 列数，默认 3 */
  cols?: number;
};

/**
 * T131 · 编号清单
 *
 * 来源：FredTalk 片尾的「01–07 项目清单」和中间的「01 选画面 / 02 做编排 / 03 查衔接」——
 * 编号大字 + 一句小字，格子等宽，当前项挂一个强调色标签。
 *
 * 为什么有用：我们原来把三条、五条并排成一张表，观众读的是「表格」；
 * 编号格让每一条都变成一个可数的对象，「第几步」这件事一眼看得见。
 *
 * 动效：每格从下方 18px 浮起 + 淡入，按 stagger 错峰；强调格晚两帧、
 * 边框由灰转强调色，别的什么都不动（落定后停住）。
 */
export const T131NumberedGrid: React.FC<T131Props> = ({
  title,
  items,
  accentIndex,
  stagger = 6,
  cols = 3,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bg } = useStageBackdrop();

  const pTitle = Math.min(1, Math.max(0, frame / (fps * 0.5)));

  return (
    <AbsoluteFill
      style={{
        background: bg,
        padding: sp(11),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: sp(6),
      }}
    >
      {title ? (
        <div
          style={{
            opacity: fade(pTitle),
            transform: `translateY(${(1 - pTitle) * 14}px)`,
            fontFamily: font.sans,
            fontSize: type.m,
            fontWeight: 660,
            color: palette.ink,
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </div>
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: sp(2.5),
        }}
      >
        {items.map((it, i) => {
          const p = Math.min(1, Math.max(0, (frame - 6 - i * stagger) / 14));
          const e = E.snap(Math.min(1, p));
          const on = accentIndex === i;
          // 强调格比别人晚 2 帧亮起来
          const pOn = on ? Math.min(1, Math.max(0, (frame - 6 - i * stagger - 10) / 10)) : 0;
          return (
            <div
              key={i}
              style={{
                opacity: fade(p),
                transform: `translateY(${(1 - e) * 18}px)`,
                border: `1px solid ${on ? `rgba(99,91,255,${0.25 + 0.55 * pOn})` : 'rgba(255,255,255,0.10)'}`,
                background: on ? `rgba(99,91,255,${0.10 * pOn})` : 'rgba(255,255,255,0.03)',
                borderRadius: 18,
                padding: `${sp(2.6)}px ${sp(2.8)}px`,
                minHeight: sp(15),
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: sp(2),
              }}
            >
              <div
                style={{
                  fontFamily: font.mono,
                  fontSize: type.micro,
                  letterSpacing: '0.16em',
                  color: on ? palette.accentSoft : 'rgba(242,242,245,0.38)',
                }}
              >
                {String(i + 1).padStart(2, '0')}
              </div>
              <div>
                <div
                  style={{
                    fontFamily: font.sans,
                    fontSize: type.s,
                    fontWeight: 640,
                    color: palette.ink,
                    lineHeight: 1.3,
                  }}
                >
                  {it.text}
                </div>
                {it.sub ? (
                  <div
                    style={{
                      marginTop: sp(0.6),
                      fontFamily: font.sans,
                      fontSize: type.micro,
                      color: 'rgba(242,242,245,0.5)',
                      lineHeight: 1.4,
                    }}
                  >
                    {it.sub}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const T131_LABEL = '编号清单';
export const T131_USE = ['list', 'steps', 'explain', 'recap'];
export const T131_DESC = '01–N 编号格阵列，逐格浮起，当前项挂强调色；比并排表格更像「在点名」';
