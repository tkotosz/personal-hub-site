import { expect, it } from 'vitest';
import { mockData } from '../../mock/data.ts';
import { shapesOf } from '../map/adventures.ts';
import type { Coordinate, Shape } from '../map/types.ts';
import { isAnyIn, levelsOf, placeOf } from './levels.ts';

const { places } = mockData('https://site.test');
const [countries, regions, towns] = [places.countries, places.regions, places.towns].map(shapesOf);

it('keeps a country without a region as a whole among the regions', () => {
  const levels = levelsOf(countries, regions, towns);
  // the Kettle Hills end where the Far Coast begins
  expect(levels.regions!.areas.map((a) => [a.id, a.name])).toEqual([['countries 2', 'The Far Coast'], ['0', 'Old Mill Vale'], ['1', 'Kettle Hills'], ['2', 'Reedlands']]);
  expect(levels.countries!.areas.map((a) => a.id)).toEqual(['0', '1', '2']);
  expect(levels.towns!.areas).toHaveLength(4);
  expect(levelsOf(countries, [], []).regions!.areas).toHaveLength(3);
  // what is closer in has not come yet: countries however close it is
  expect(levelsOf(countries, undefined, undefined)).toEqual({ countries: { areas: levels.countries!.areas } });
});

it('finds the place that was tapped in the list of its kind', () => {
  expect(placeOf('regions', 'countries 2')).toEqual(['countries', 2]);
  expect(placeOf('regions', '2')).toEqual(['regions', 2]);
});

it('knows what is in an area by its inside, not by its border', () => {
  const shape = (...rings: Coordinate[][]): Shape => ({ name: 'Heronia', strength: 1, rings });
  const block = (west: number, east: number): Coordinate[] => [[west, 0], [east, 0], [east, 2], [west, 2]];
  const country = shape(block(0, 10), block(20, 22));
  expect(isAnyIn(country, [shape(block(21, 22))])).toBe(true);
  // a neighbor's region whose border lies a little inside
  expect(isAnyIn(country, [shape(block(9.9, 12))])).toBe(false);
  // one around a bay, whose middle is in the water
  const bay = shape([[10, 0], [16, 0], [16, 3], [15, 3], [15, 1], [11, 1], [11, 3], [10, 3]]);
  expect(isAnyIn(bay, [bay])).toBe(true);
  // a hole in a country is not in it
  expect(isAnyIn(shape(block(0, 10), [[4, 0.5], [6, 0.5], [6, 1.5], [4, 1.5]]), [shape([[4, 0.5], [6, 0.5], [6, 1.5], [4, 1.5]])])).toBe(false);
  expect(isAnyIn(country, [shape()])).toBe(false);
});
