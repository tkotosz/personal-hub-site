import { expect, it } from 'vitest';
import type { Line, Sum } from './answers.ts';
import { detailsOf, grams, isFor, makeOf, shortSum, sumOf, sumShown, weightShown } from './gear.ts';

const sum = (carriedGrams: number, wornGrams = 0, carriedNotWeighed = 0, wornNotWeighed = 0, variant: string | null = null): Sum => ({ variant, carriedGrams, wornGrams, carriedNotWeighed, wornNotWeighed });

it('writes weights, and says which ones are the maker\'s', () => {
  expect([5, 999, 1000, 1315, 3450, 9400, 9949, 12_440].map(grams)).toEqual(['5 g', '999 g', '1 kg', '1.32 kg', '3.45 kg', '9.4 kg', '9.95 kg', '12.4 kg']);
  expect(weightShown({ grams: 770, from: 'SCALE' })).toBe('770 g');
  expect(weightShown({ grams: 380, from: 'MAKER' }, 3)).toBe('about 1.14 kg');
});

it('never has a sum that looks complete and is not', () => {
  expect(sumShown(sum(9400, 0, 6))).toBe('9.4 kg +, 6 not weighed yet');
  expect(sumShown(sum(9400))).toBe('9.4 kg');
  expect(sumShown(sum(0, 0, 2, 1))).toBe('3 not weighed yet');
  expect(sumShown(sum(0))).toBe('');
  expect(sumShown(sum(1200, 340, 0, 2))).toBe('1.2 kg carried, 340 g + worn, 2 not weighed yet');
  expect(sumShown(sum(254, 0, 1), ' inside')).toBe('254 g + inside, 1 not weighed yet');
  expect(shortSum(sum(0, 613, 0, 6))).toBe('613 g +');
  expect(shortSum(sum(0, 0, 3))).toBe('');
});

it('takes the sum and the things of a variant', () => {
  const sums = [sum(1, 0, 0, 0, 'Summer'), sum(2, 0, 0, 0, 'Winter')];
  expect(sumOf(sums, 'Winter').carriedGrams).toBe(2);
  expect(sumOf([sum(3)], null).carriedGrams).toBe(3);
  expect(sumOf([], null).carriedGrams).toBe(0);
  const line = (variant: string | null) => ({ variant }) as Line;
  expect([null, 'Summer', 'Winter'].map((v) => isFor(line(v), 'Winter'))).toEqual([true, false, true]);
});

it('says of a thing what its name does not', () => {
  expect(makeOf({ name: 'Tent', brand: 'Nordal', model: 'Owl 1' })).toBe('Nordal Owl 1');
  expect(makeOf({ name: 'The nordal tent', brand: 'Nordal', model: null })).toBe('');
  expect(detailsOf({ part: 'poles', quantity: 2 } as Line)).toEqual(['poles', '2 pieces']);
  expect(detailsOf({ part: null, quantity: 1 } as Line)).toEqual([]);
});
