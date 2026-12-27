import React from 'react';
import {palette} from '../kit';

export type Point = readonly [number, number];

export function pointOnTrace(points: readonly [Point, Point, ...Point[]], fraction: number): Point {
  const lengths = points.slice(1).map(([x, y], index) => Math.hypot(x - points[index][0], y - points[index][1]));
  let remaining = fraction * lengths.reduce((sum, length) => sum + length, 0);
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i];
    if (length && remaining <= length) {
      const [x, y] = points[i];
      const [nextX, nextY] = points[i + 1];
      return [x + (nextX - x) * remaining / length, y + (nextY - y) * remaining / length];
    }
    remaining -= length;
  }
  return points[points.length - 1];
}

type Props = {
  points: readonly [Point, Point, ...Point[]];
  progress: number;
  color?: string;
  weight?: number;
  tip?: React.ReactNode;
};

/** Mount in an SVG. The tip's local origin is the physical point of contact. */
export function ContactTrace({points, progress, color = palette.accent, weight = 5, tip}: Props) {
  const visible = Math.min(1, Math.max(0, progress));
  const [x, y] = pointOnTrace(points, visible);
  return <>
    {visible > 0 && <polyline points={points.map((point) => point.join(',')).join(' ')} pathLength={1}
      fill="none" stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray={`${visible} 1`} />}
    {tip && <g transform={`translate(${x}, ${y})`}>{tip}</g>}
  </>;
}
