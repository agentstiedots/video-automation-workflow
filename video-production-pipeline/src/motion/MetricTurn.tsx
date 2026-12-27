import React from 'react';
import {palette} from '../kit';

type Props = {before: string; after: string; progress: number; highlight?: string};

/** Uses the two measured values as endpoints. The clipping window stays put. */
export function MetricTurn({before, after, progress, highlight = palette.accent}: Props) {
  return <div style={{display: 'grid', overflow: 'hidden', lineHeight: 1.05}}>
    <span style={{gridArea: '1/1', transform: `translateY(${-100 * progress}%)`}}>{before}</span>
    <span style={{gridArea: '1/1', color: highlight, transform: `translateY(${100 * (1 - progress)}%)`}}>{after}</span>
  </div>;
}
