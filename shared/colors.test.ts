import { expect, it } from 'vitest';
import type { Adventure } from './answers.ts';
import { colorsOf } from './colors.ts';

const adventure = (slug: string, from: string | null) => ({ slug, from }) as Adventure;

it('keeps the color of an adventure when others come', () => {
  const [old, late] = [adventure('old', '2025-01-01'), adventure('late', '2026-01-01')];
  const before = colorsOf([late, old]);
  const after = colorsOf([adventure('new', '2026-06-01'), adventure('planned', null), late, old]);
  expect(after.get('old')).toBe(before.get('old'));
  expect(after.get('late')).toBe(before.get('late'));
  expect(new Set(after.values()).size).toBe(4);
});
