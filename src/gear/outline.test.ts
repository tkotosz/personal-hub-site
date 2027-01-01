import { expect, it } from 'vitest';
import { middleOf } from './outline.ts';

it('finds the middle of an outline', () => {
  expect(middleOf('M10 20L30 20L30 60L10 60Z')).toEqual([20, 40]);
  expect(middleOf('M0 0C0 -10 40 -10 40 0C40 10 0 10 0 0Z')).toEqual([20, 0]);
  expect(middleOf('M1.5 2L2.5 4Z')).toEqual([2, 3]);
  expect(middleOf('')).toEqual([0, 0]);
});
