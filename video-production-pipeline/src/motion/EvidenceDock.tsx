import React from 'react';
import {font, sp, themeOf, type} from '../kit';

type Props = {
  operands: readonly [string, string];
  finding: string;
  progress: number;
  anchor: 'left' | 'right';
  evidence?: React.ReactNode;
  theme?: 'light' | 'dark';
};

/** Place this next to the object receiving the evidence. The parent owns position and timing. */
export function EvidenceDock({operands, finding, progress, anchor, evidence, theme = 'light'}: Props) {
  const appearance = themeOf(theme);
  const hidden = (1 - Math.max(0, Math.min(1, progress))) * 100;
  if (hidden === 100) return null;
  const [origin, recipient] = operands;

  return <aside style={{
    display: 'grid', gap: sp(1), padding: `${sp(1)}px ${sp(2)}px`,
    background: appearance.bg, color: appearance.ink, border: `1px solid ${appearance.hairline}`,
    fontFamily: `${font.pingFang}, sans-serif`, boxSizing: 'border-box',
    clipPath: anchor === 'right' ? `inset(0 0 0 ${hidden}%)` : `inset(0 ${hidden}% 0 0)`,
  }}>
    <div style={{display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
      alignItems: 'center', gap: sp(2), fontSize: type.small, lineHeight: 1.25}}>
      <span style={{overflowWrap: 'anywhere'}}>{anchor === 'left' ? recipient : origin}</span>
      <strong style={{fontWeight: 500, textAlign: 'center'}}>{finding}</strong>
      <span style={{textAlign: 'right', overflowWrap: 'anywhere'}}>{anchor === 'left' ? origin : recipient}</span>
    </div>
    {evidence}
  </aside>;
}
