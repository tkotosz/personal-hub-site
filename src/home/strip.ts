import type { StageShare } from '../../shared/answers.ts';

/** The heights of a trail as a strip across the window, with what is done of it, and those of a day on its card. */
export type Range = [from: number, to: number];
/** Less than this between the lowest and the highest place fills only a part of the drawing. */
const FLAT_METERS = 200;
/** How much of it is below the lowest place. */
const GROUND = 0.15;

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

/** The heights as points in a box of 1000 by 100: `top` reaches its upper edge, `bottom` its lower one. */
const pointsOf = (heights: number[], top: number, bottom: number): string =>
  heights.map((h, i) => `${((i / (heights.length - 1)) * 1000).toFixed(1)} ${(97 - (Math.max(0, h - bottom) / Math.max(1, top - bottom)) * 94).toFixed(1)}`).join('L');

/** A filled shape in that box. */
export const heightsPath = (heights: number[], top: number): string => (heights.length < 2 ? '' : `M0 100L${pointsOf(heights, top, 0)}L1000 100Z`);

/** The climb of one day: the shape and the line on top of it. A flat day looks flat, and there is ground below the lowest place. Null without heights. */
export function climbOf(heights: number[] | null): { shape: string; line: string } | null {
  if (heights === null || heights.length < 2) return null;
  const low = Math.min(...heights);
  const high = Math.max(...heights, low + FLAT_METERS);
  const points = pointsOf(heights, high, low - (high - low) * GROUND);
  return { shape: `M0 100L${points}L1000 100Z`, line: `M${points}` };
}
