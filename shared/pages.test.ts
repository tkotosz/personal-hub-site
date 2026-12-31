import { expect, it } from 'vitest';
import { menuOf, numbersShown, pageOf, partsOf } from './pages.ts';

it('knows the addresses of the site', () => {
  expect(pageOf('/')).toEqual({ name: 'home' });
  expect(pageOf('/map/')).toEqual({ name: 'map' });
  expect(pageOf('/sources')).toEqual({ name: 'sources' });
  expect(pageOf('/adventures/lantern-way')).toEqual({ name: 'adventure', slug: 'lantern-way' });
  for (const path of ['/adventures', '/adventures/', '/adventures/Lantern', '/adventures/a--b', '/adventures/-a', '/adventures/a/b', `/adventures/${'a'.repeat(81)}`, '/adventures/%3Cb%3E', '//map', '/trips'])
    expect(pageOf(path), path).toEqual({ name: 'unknown' });
});

it('leaves parts without anything in them out of the menu', () => {
  const texts = (path: string, ...of: Parameters<typeof partsOf>) => menuOf(partsOf(...of), path).map((i) => i.text);
  expect(texts('/', [], null)).toEqual(['Projects', 'About']);
  expect(texts('/', undefined, undefined)).toEqual(['Projects', 'About']);
  expect(texts('/map', [], { countryCount: 1, townCount: 0, summitCount: 0 })).toEqual(['Home', 'Map', 'Projects', 'About']);
  expect(menuOf({ map: true, adventures: true }, '/map').filter((i) => i.isHere).map((i) => i.text)).toEqual(['Map']);
});

it('writes the numbers, and none for nothing', () => {
  expect(numbersShown({ countryCount: 1, townCount: 1200, summitCount: 0 }).map((n) => `${n.number} ${n.text}`)).toEqual(['1 country', '1\u202f200 towns']);
  expect(numbersShown(null)).toEqual([]);
});
