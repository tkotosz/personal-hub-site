import { expect, it } from 'vitest';
import { climbOf, doneRanges, heightsPath } from './strip.ts';

const stage = (number: number, distanceMeters: number, ...doneShares: number[]) => ({ number, distanceMeters, isDone: false, doneShares });

it('puts what is done of each stage on the whole trail', () => {
  expect(doneRanges([stage(1, 1000, 0, 1), stage(2, 3000, 0, 0.5, 0.75, 1), stage(3, 4000)])).toEqual([[0, 0.3125], [0.40625, 0.5]]);
  expect(doneRanges([])).toEqual([]);
});

it('draws heights, the highest up to the edge', () => {
  expect(heightsPath([0, 500, 1000], 1000)).toBe('M0 100L0.0 97.0L500.0 50.0L1000.0 3.0L1000 100Z');
  expect(heightsPath([10], 1000)).toBe('');
});

it('draws the climb of a day from its lowest place, with ground below it', () => {
  expect(climbOf([100, 100, 1100])).toEqual({ shape: 'M0 100L0.0 84.7L500.0 84.7L1000.0 3.0L1000 100Z', line: 'M0.0 84.7L500.0 84.7L1000.0 3.0' });
});

it('draws a flat day flat', () => {
  // 20 meters up, a tenth of what fills the drawing
  expect(climbOf([90, 110])!.line).toBe('M0.0 84.7L1000.0 76.6');
});

it('draws no climb without heights', () => {
  expect(climbOf(null)).toBeNull();
  expect(climbOf([])).toBeNull();
});
