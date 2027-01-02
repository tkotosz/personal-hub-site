import { expect, it } from 'vitest';
import type { Adventure } from '../../shared/answers.ts';
import { litAfter, orderOf, stepOf } from './lightUp.ts';

const adventure = (slug: string, from: string | null, more: Partial<Adventure> = {}) => ({ slug, from, done: ['line'], ahead: [], ...more }) as unknown as Adventure;

it('lights them in the order they began, what is only planned last', () => {
  const owl = adventure('owl-walk', null, { done: [], ahead: ['line'] });
  expect(orderOf([adventure('goose', '2026-05-01'), owl, adventure('duck', '2025-08-02'), adventure('copper', '2026-05-01')])).toEqual(['duck', 'copper', 'goose', 'owl-walk']);
  // one without a line would only be a pause
  expect(orderOf([adventure('goose', '2026-05-01'), adventure('duck', '2025-08-02', { done: [] })])).toEqual(['goose']);
  expect(orderOf([])).toEqual([]);
});

it('takes its time between two, and no more than 3 seconds for all', () => {
  expect([1, 2, 5, 7].map(stepOf)).toEqual([350, 350, 350, 350]);
  // the last one begins early enough to be there then
  for (const count of [8, 20, 300]) expect(stepOf(count) * (count - 1) + 600).toBeCloseTo(3000);
});

it('lights the first at once and then one after the other, by the clock', () => {
  expect([0, 350, 699.8, 1050, 1400, 60_000].map((ms) => litAfter(ms, 5))).toEqual([1, 2, 3, 4, 5, 5]);
  expect(litAfter(0, 1)).toBe(1);
  expect([0, 1200, 2400].map((ms) => litAfter(ms, 41))).toEqual([1, 21, 41]);
});
