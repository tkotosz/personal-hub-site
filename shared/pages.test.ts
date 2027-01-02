import { expect, it } from 'vitest';
import { UNWRITTEN, WRITTEN } from '../mock/texts.ts';
import type { KitListed } from './answers.ts';
import { menuOf, numbersShown, pageOf, partsOf, tabsOf } from './pages.ts';

const kit = (slug: string, isBike = false) => ({ slug, name: slug.toUpperCase(), describes: isBike ? {} : null }) as KitListed;

it('knows the addresses of the site', () => {
  expect(pageOf('/')).toEqual({ name: 'home' });
  expect(pageOf('/map/')).toEqual({ name: 'map' });
  expect(pageOf('/sources')).toEqual({ name: 'sources' });
  expect(pageOf('/adventures/lantern-way')).toEqual({ name: 'adventure', slug: 'lantern-way' });
  expect(pageOf('/lakes')).toEqual({ name: 'lakes' });
  expect(pageOf('/gear')).toEqual({ name: 'gear' });
  expect(pageOf('/gear/weekend-by-bike/')).toEqual({ name: 'kit', slug: 'weekend-by-bike' });
  for (const path of [`/gear/${'0a'.repeat(16)}/small`, '/gear//a', '/gear/A', '/adventures', '/adventures/', '/adventures/Lantern', '/adventures/a--b', '/adventures/-a', '/adventures/a/b', `/adventures/${'a'.repeat(81)}`, '/adventures/%3Cb%3E', '//map', '/trips', '/lakes/mirror-lake'])
    expect(pageOf(path), path).toEqual({ name: 'unknown' });
});

it('leaves parts without anything in them out of the menu', () => {
  const texts = (path: string, ...of: Parameters<typeof partsOf>) => menuOf(partsOf(...of), path).map((i) => i.text);
  expect(texts('/', [], null, [], WRITTEN)).toEqual(['Projects', 'About']);
  expect(texts('/', undefined, undefined, undefined, WRITTEN)).toEqual(['Projects', 'About']);
  expect(texts('/map', [], { countryCount: 1, townCount: 0, summitCount: 0 }, [], WRITTEN)).toEqual(['Home', 'Map', 'Projects', 'About']);
  expect(texts('/', [], null, [kit('a')], WRITTEN)).toEqual(['Gear', 'Projects', 'About']);
  expect(texts('/map', [], null, [kit('a')], { ...UNWRITTEN, about: ['Hello.'] })).toEqual(['Home', 'Gear', 'About']);
  expect(texts('/', [], null, [], UNWRITTEN)).toEqual([]);
  const here = (path: string) => menuOf({ map: true, adventures: true, gear: true, projects: true, about: true }, path).flatMap((i) => (i.current === undefined ? [] : [[i.text, i.current]]));
  expect(here('/map')).toEqual([['Map', 'page']]);
  expect(here('/gear')).toEqual([['Gear', 'page']]);
  expect(here('/gear/weekend-by-bike')).toEqual([['Gear', 'true']]);
  expect(here('/')).toEqual([]);
});

it('has a tab for each kit, and one for all bikes', () => {
  const tabs = (kits: KitListed[], slug: string | null) => tabsOf(kits, slug).map((t) => `${t.text} ${t.href} ${t.current ?? ''}`.trim());
  expect(tabs([kit('a')], 'a')).toEqual([]);
  expect(tabs([kit('a'), kit('b', true)], 'b')).toEqual(['A /gear/a', 'B /gear/b page']);
  expect(tabs([kit('a'), kit('b', true), kit('c', true)], 'c')).toEqual(['A /gear/a', 'Bikes /gear#bikes true']);
  expect(tabs([kit('a'), kit('b', true), kit('c', true)], null)).toEqual(['A /gear/a', 'Bikes /gear#bikes']);
  expect(tabs([kit('b', true), kit('c', true)], null)).toEqual([]);
});

it('writes the numbers, and none for nothing', () => {
  expect(numbersShown({ countryCount: 1, townCount: 1200, summitCount: 0 }).map((n) => `${n.number} ${n.text}`)).toEqual(['1 country', '1\u202f200 towns']);
  expect(numbersShown(null)).toEqual([]);
});
