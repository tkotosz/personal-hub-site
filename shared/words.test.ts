import { expect, it } from 'vitest';
import { count, dayText, hoursMinutes, kilometers, percentDone, spanOf, sportName } from './words.ts';

it('writes numbers', () => {
  expect(count(12450.4)).toBe('12\u202f450');
  expect(kilometers(48_612)).toBe('48.6 km');
  expect(kilometers(18_000)).toBe('18 km');
  expect(kilometers(99_970)).toBe('100 km');
  expect(kilometers(1_183_100)).toBe('1\u202f183 km');
  expect(hoursMinutes(8040)).toBe('2h 14m');
  expect(hoursMinutes(7199)).toBe('2h 00m');
  expect(hoursMinutes(2700)).toBe('45m');
});

it('writes days', () => {
  expect(dayText('2026-05-01')).toBe('1 May 2026');
  expect(spanOf('2026-05-01', '2026-05-01')).toBe('1 May 2026');
  expect(spanOf('2026-05-01', '2026-05-09')).toBe('1 to 9 May 2026');
  expect(spanOf('2026-04-28', '2026-05-03')).toBe('28 April to 3 May 2026');
  expect(spanOf('2026-12-30', '2027-01-02')).toBe('30 December 2026 to 2 January 2027');
});

it('says 100% only for all of it', () => {
  expect(percentDone(0, 100)).toBe(0);
  expect(percentDone(1, 1000)).toBe(1);
  expect(percentDone(999, 1000)).toBe(99);
  expect(percentDone(1000, 1000)).toBe(100);
  expect(percentDone(5, 0)).toBe(0);
});

it('names sports', () => expect(sportName('trail_running_v2')).toBe('Trail running'));
