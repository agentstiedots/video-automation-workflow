import { Easing } from 'remotion';

// Stageshow separates travel from an arrival. Remotion samples both from its frame clock.
export const travel = Easing.bezier(.45, 0, .1, 1);
export const arrive = Easing.bezier(.25, .8, .25, 1);

export const progress = (time: number, start: number, seconds: number) =>
  Math.min(1, Math.max(0, (time - start) / seconds));

/** Reveal an incoming layer along a softly feathered edge, without moving either layer. */
export const softEdge = (fraction: number, direction = 'to right') => {
  const feather = 9;
  const end = fraction * (100 + feather);
  return `linear-gradient(${direction}, black ${end - feather}%, transparent ${end}%)`;
};
