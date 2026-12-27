import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { E, fade, font, palette, sp, type } from '../kit';
import { useStageBackdrop } from './_base';

export type T135Props = {
  items: string[];
  /** 当前项（0 起）。它会变成一颗深色实心胶囊 */
  active: number;
  /** 右边配一句说明，可省 */
  aside?: string;
  title?: string;
};

/**
 * T135 · 菜单高亮
 *
 * 来源：FredTalk 白底那条片最常用的一招——左边一列灰色小字，
 * 讲到哪一项，那一项就**变成一颗深色实心胶囊**（白字），其余仍是灰字。
 * 观众不用听，看胶囊在哪儿就知道现在讲第几项。
 *
 * 动效：胶囊是一块**跟着走的高亮层**（不是每项自己变颜色），
 * 换项时它从上一项滑到下一项，后面的数字/文字跟着换。
 */
export const T135MenuHighlight: React.FC<T135Props> = ({ items, active, aside, title }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { bg } = useStageBackdrop();
  const t = frame / fps;

  const rowH = 84;
  const gap = 10;
  const pIn = Math.min(1, Math.max(0, t / 0.4));
  const pMove = E.snap(Math.min(1, Math.max(0, (t - 0.18) / 0.42)));

  return (
    <AbsoluteFill style={{ background: bg, padding: sp(11), display: 'flex', flexDirection: 'row', alignItems: 'center', gap: sp(9) }}>
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap, minWidth: sp(46) }}>
        {title ? (
          <div
            style={{
              opacity: fade(pIn),
              fontFamily: font.mono,
              fontSize: type.micro,
              letterSpacing: '0.18em',
              color: 'rgba(242,242,245,0.4)',
              marginBottom: sp(1),
            }}
          >
            {title}
          </div>
        ) : null}

        {/* 高亮层：一颗胶囊，位置随 active 滑动 */}
        <div
          style={{
            position: 'absolute',
            top: (title ? 44 : 0) + active * (rowH + gap),
            left: 0,
            right: 0,
            height: rowH,
            borderRadius: 999,
            background: palette.ink,
            transform: `scaleX(${0.06 + 0.94 * pMove})`,
            transformOrigin: 'left center',
            opacity: fade(pIn),
          }}
        />

        {items.map((it, i) => {
          const on = i === active;
          return (
            <div
              key={i}
              style={{
                position: 'relative',
                zIndex: 1,
                height: rowH,
                display: 'flex',
                alignItems: 'center',
                paddingLeft: sp(3.4),
                fontFamily: font.sans,
                fontSize: type.m,
                fontWeight: on ? 680 : 520,
                color: on ? palette.inkDark : 'rgba(242,242,245,0.42)',
                opacity: fade(Math.min(1, Math.max(0, (t - i * 0.04) / 0.32))),
                letterSpacing: '-0.01em',
              }}
            >
              {it}
            </div>
          );
        })}
      </div>

      {aside ? (
        <div
          style={{
            flex: 1,
            opacity: fade(Math.min(1, Math.max(0, (t - 0.34) / 0.34))),
            fontFamily: font.sans,
            fontSize: type.s,
            lineHeight: 1.5,
            color: 'rgba(242,242,245,0.6)',
          }}
        >
          {aside}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const T135_LABEL = '菜单高亮';
export const T135_USE = ['list', 'structure', 'explain', 'nav'];
export const T135_DESC = '左侧一列灰字，当前项变成深色实心胶囊，胶囊整块滑动换项';
