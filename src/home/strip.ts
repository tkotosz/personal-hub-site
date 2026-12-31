import type { StageShare } from '../../shared/answers.ts';

/** The heights of a trail as a strip across the window, with what is done of it. */
export type Range = [from: number, to: number];

/** What is done of the whole trail, from 0 to 1 along it; parts that touch are one. */
export function doneRanges(stages: StageShare[]): Range[] {
  const all = stages.reduce((sum, s) => sum + s.distanceMeters, 0);
  if (all <= 0) return [];
  const ranges: Range[] = [];
  let before = 0;
  for (const { distanceMeters, doneShares } of stages) {
    for (let i = 0; i + 1 < doneShares.length; i += 2) {
      const [from, to] = [(before + doneShares[i] * distanceMeters) / all, (before + doneShares[i + 1] * distanceMeters) / all];
      const last = ranges.at(-1);
      if (last !== undefined && from - last[1] < 0.0005) last[1] = to;
      else ranges.push([from, to]);
    }
    before += distanceMeters;
  }
  return ranges;
}

/** A filled shape in a box of 1000 by 100; `top` is the height that reaches its upper edge. */
export function heightsPath(heights: number[], top: number): string {
  if (heights.length < 2) return '';
  const points = heights.map((h, i) => `L${((i / (heights.length - 1)) * 1000).toFixed(1)} ${(97 - (Math.max(0, h) / Math.max(1, top)) * 94).toFixed(1)}`);
  return `M0 100${points.join('')}L1000 100Z`;
}
