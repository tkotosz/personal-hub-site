import * as kit from '@tkotosz/adventure-kit/words';
import { expect, it } from 'vitest';
import * as words from './words.ts';

it('writes numbers and days', () => {
  expect(words.count(12450.4)).toBe('12\u202f450');
  expect(words.kilometers(48_612)).toBe('49 km');
  expect(words.spanOf('2026-05-01', null)).toBe('Since 1 May 2026');
  expect(words.spanOf('2026-04-28', '2026-05-03')).toBe('28 April to 3 May 2026');
  expect(words.monthOf('2027-01')).toBe('January 2027');
  expect(words.monthOf('2026-12')).toBe('December 2026');
  expect(words.percent(999, 1000)).toBe('99%');
});

it('writes them as the kit does', () => {
  // its space between thousands may break
  const plain = (text: string) => text.replaceAll('\u202f', ' ');
  for (const n of [0, 7.5, 999, 1000, 12_450.4, 1_183_100]) {
    expect(plain(words.count(n))).toBe(kit.count(n));
    expect(plain(words.kilometers(n))).toBe(kit.kilometers(n));
  }
  for (const [from, to] of [['2026-05-01', '2026-05-01'], ['2026-05-01', '2026-05-09'], ['2026-04-28', '2026-05-03'], ['2026-12-30', '2027-01-02'], ['2026-05-01', null]] as const) {
    expect(words.spanOf(from, to)).toBe(kit.spanOf(from, to));
  }
  for (const [done, all] of [[0, 100], [1, 1000], [512, 1000], [999, 1000], [1000, 1000], [5, 0]]) expect(words.percent(done, all)).toBe(kit.percent(done, all));
});

it('cuts a sentence after its commas, but no number', () => {
  expect(words.clausesOf('By foot, by bike, and 1,500 m up.')).toEqual(['By foot,', 'by bike,', 'and 1,500 m up.']);
  expect(words.clausesOf('By foot.')).toEqual(['By foot.']);
});
