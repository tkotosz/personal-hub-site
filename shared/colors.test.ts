import { expect, it } from 'vitest';
import type { Adventure } from './answers.ts';
import { colorsOf, LAKES } from './colors.ts';

const adventure = (slug: string, from: string | null) => ({ slug, from }) as Adventure;

it('keeps the color of an adventure when others come', () => {
  const [old, late] = [adventure('old', '2025-01-01'), adventure('late', '2026-01-01')];
  const before = colorsOf([late, old]);
  const after = colorsOf([adventure('new', '2026-06-01'), adventure('planned', null), late, old]);
  expect(after.get('old')).toBe(before.get('old'));
  expect(after.get('late')).toBe(before.get('late'));
  expect(new Set(after.values()).size).toBe(4);
});

it('has a color for the lakes that no adventure gets, however many there are', () => {
  const colors = (count: number) => [...colorsOf(Array.from({ length: count }, (_, i) => adventure(`a${i}`, `20${10 + i}-01-01`))).values()];
  // these are on the site: the lakes change none of them
  expect(colors(7)).toEqual(['#4aa8ff', '#fb923c', '#f06cb0', '#9fc63a', '#a48bff', '#e8503f', '#e3c02f']);
  expect(colors(20)).not.toContain(LAKES);
  expect(colors(8)[7]).toBe(colors(8)[0]);
});
