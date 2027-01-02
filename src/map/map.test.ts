import { expect, it } from 'vitest';
import type { Adventure, Answers, Photo } from '../../shared/answers.ts';
import { mockLakes } from '../../mock/lakes.ts';
import { LAKES } from '../../shared/colors.ts';
import { decoded } from '../kit.ts';
import { lakesOnMap, noteOf } from './adventures.ts';
import { boxOf, fitted, pathOf } from './flat.ts';
import { placed, widthOf } from './labels.ts';
import { wholeOf } from './whole.ts';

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

it('shows the adventures, and everything else only without any', () => {
  const countries = [{ name: 'Lanternland', strength: 3, rings: [[[5, 45], [6, 46]]] as [number, number][][] }];
  const routes: [number, number][][] = [[[7, 47]]];
  const one = { id: 'a', name: 'A', note: '', from: null, color: '#fff', done: [[[1, 2]]] as [number, number][][], ahead: [[[3, 4]]] as [number, number][][] };
  expect(wholeOf({ adventures: [one], countries, routes }).points).toEqual([[1, 2], [3, 4]]);
  expect(wholeOf({ adventures: [], countries, routes }).points).toEqual([[5, 45], [6, 46], [7, 47]]);
  // what comes later changes the view only when it is what the map is about
  expect(wholeOf({ adventures: [one] }).key).toBe(wholeOf({ adventures: [one], countries, routes }).key);
  expect(wholeOf({ adventures: [] }).key).not.toBe(wholeOf({ adventures: [], countries }).key);
});

const { list, page } = mockLakes(() => ({}) as Photo);
const answer = (more: Partial<Answers['lakes']>): Answers['lakes'] => ({ publicLakes: null, publicLakePages: [], ...more });
const pages = [{ ...page, preview: null }];

it('has the lakes on the map as one adventure, dashed around those still to ride', () => {
  const [lakes, ...others] = lakesOnMap(answer({ publicLakes: list, publicLakePages: pages }));
  expect(others).toEqual([]);
  expect(lakes).toMatchObject({ id: '/lakes', name: 'Eight lakes worth riding around', note: '4 of 8', from: '2021-06-14', color: LAKES });
  // one of the four still to ride has no way to draw
  expect([lakes.done.length, lakes.ahead.length]).toEqual([4, 3]);
  // the lake with a page is drawn once
  expect(lakesOnMap(answer({ publicLakes: list }))).toEqual([lakes]);
  const open = list.lakes.filter((l) => l.sums.count === 0);
  expect(lakesOnMap(answer({ publicLakes: { ...list, lakes: open } }))).toMatchObject([{ note: '0 of 4', from: null, done: [] }]);
});

it('has the lake with a page without the list, and nothing without both', () => {
  const [lake, ...others] = lakesOnMap(answer({ publicLakePages: pages }));
  expect(others).toEqual([]);
  expect(lake).toEqual({ id: '/adventures/around-mirror-lake', name: 'Around Mirror Lake', note: '9 times', from: '2021-06-14', color: LAKES, done: page.way.map(decoded), ahead: [], isUnder: true });
  const once = [{ ...pages[0], sums: { ...page.sums, count: 1 } }];
  expect(lakesOnMap(answer({ publicLakePages: once }))[0].note).toBe('once');
  for (const none of [undefined, answer({}), answer({ publicLakes: { ...list, lakes: [] } }), answer({ publicLakePages: [{ ...pages[0], way: [] }] })]) expect(lakesOnMap(none)).toEqual([]);
});

it('says how far an adventure is', () => {
  expect(noteOf(adventure('a', '2026-01-01'))).toBe('2026');
  expect(noteOf(adventure('a', '2026-01-01', { state: 'ONGOING', to: null }))).toBe('under way');
  expect(noteOf(adventure('a', null, { state: 'PLANNED' }))).toBe('ahead');
  expect(noteOf(adventure('a', '2026-01-01', { state: 'ONGOING', trail: {} as Adventure['trail'], doneMeters: 512, distanceMeters: 1000 }))).toBe('51%');
});
