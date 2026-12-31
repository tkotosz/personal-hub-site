import { expect, it } from 'vitest';
import type { Adventure } from '../../shared/answers.ts';
import { encoded } from '../../mock/world.ts';
import { colorsOf, noteOf } from './adventures.ts';
import { boxOf, fitted, pathOf } from './flat.ts';
import { placed, widthOf } from './labels.ts';
import { decoded } from './polyline.ts';

it('reads lines with 5 and with 4 decimals', () => {
  // the example of the format's own description
  expect(decoded('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]]);
  expect(decoded(encoded([[45.1234, -5.5], [-1.5, 6.0001]], 4), 4)).toEqual([[-5.5, 45.1234], [6.0001, -1.5]]);
  expect(decoded('')).toEqual([]);
});

it('puts what it shows into the free part of the window', () => {
  const box = boxOf([[[5, 45], [7, 46]]])!;
  const { scale, x, y } = fitted(box, 1000, 600, { top: 100, right: 50, bottom: 100, left: 450 });
  expect(box.left * scale + x).toBeCloseTo(450);
  expect(box.right * scale + x).toBeCloseTo(950);
  expect(((box.top + box.bottom) / 2) * scale + y).toBeCloseTo(300);
  expect(box.top).toBeLessThan(box.bottom);
  expect(boxOf([[]])).toBeNull();
  // one place alone does not fill the window with a point
  expect(fitted(boxOf([[[5, 45]]])!, 1000, 600, { top: 0, right: 0, bottom: 0, left: 0 }).scale).toBe(12_000);
  expect(pathOf([[[0, 0], [1, 0]], []], true)).toMatch(/^M0\.0000 -?0\.0000L1\.0000 -?0\.0000Z$/);
});

it('puts no name over another, and leaves out one without a place', () => {
  const area = { left: 0, top: 0, right: 400, bottom: 200 };
  const at = (id: string) => ({ id, text: 'Owl Rock', spots: [[200, 100]] as [number, number][] });
  const places = placed(['a', 'b', 'c'].map(at), area);
  // one above the line and one below it; beside it there is no room between them
  expect([...places.keys()]).toEqual(['a', 'b']);
  const [first, second] = [places.get('a')!, places.get('b')!];
  expect(Math.abs(first[1] - second[1])).toBeGreaterThan(30);
  for (const [left] of places.values()) expect(left >= 0 && left + widthOf('Owl Rock') <= 400).toBe(true);
});

const adventure = (slug: string, from: string | null, more: Partial<Adventure> = {}) => ({ slug, from, to: from, state: 'FINISHED', trail: null, ...more }) as Adventure;

it('keeps the color of an adventure when others come', () => {
  const [old, late] = [adventure('old', '2025-01-01'), adventure('late', '2026-01-01')];
  const before = colorsOf([late, old]);
  const after = colorsOf([adventure('new', '2026-06-01'), adventure('planned', null), late, old]);
  expect(after.get('old')).toBe(before.get('old'));
  expect(after.get('late')).toBe(before.get('late'));
  expect(new Set(after.values()).size).toBe(4);
});

it('says how far an adventure is', () => {
  expect(noteOf(adventure('a', '2026-01-01'))).toBe('2026');
  expect(noteOf(adventure('a', '2026-01-01', { state: 'ONGOING', to: null }))).toBe('under way');
  expect(noteOf(adventure('a', null, { state: 'PLANNED' }))).toBe('ahead');
  expect(noteOf(adventure('a', '2026-01-01', { state: 'ONGOING', trail: {} as Adventure['trail'], doneMeters: 512, distanceMeters: 1000 }))).toBe('51%');
});
