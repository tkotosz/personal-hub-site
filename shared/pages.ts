import type { Address, Adventure, Numbers } from './answers.ts';
import { count } from './words.ts';

/** The site's addresses and what is the same on every page: the server and the app both go by this. */
export type Page = { name: 'home' } | { name: 'map' } | { name: 'sources' } | { name: 'adventure'; slug: string } | { name: 'unknown' };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The page at an address; a slash too many at its end is forgiven. */
export function pageOf(pathname: string): Page {
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (path === '/') return { name: 'home' };
  if (path === '/map') return { name: 'map' };
  if (path === '/sources') return { name: 'sources' };
  const slug = /^\/adventures\/([^/]+)$/.exec(path)?.[1];
  return slug !== undefined && slug.length <= 80 && SLUG.test(slug) ? { name: 'adventure', slug } : { name: 'unknown' };
}

export const adventurePath = (slug: string): string => `/adventures/${slug}`;

/** Which parts there are: one without anything in it is on no page and in no menu. */
export type Parts = { map: boolean; adventures: boolean };

export const partsOf = (adventures: Adventure[] | undefined, numbers: Numbers | null | undefined): Parts => ({
  map: (numbers ?? null) !== null || (adventures ?? []).length > 0,
  adventures: (adventures ?? []).length > 0,
});

export type MenuItem = { href: string; text: string; isHere: boolean };
/** The menu of the page at a path. */
export const menuOf = (parts: Parts, path: string): MenuItem[] =>
  [
    ...(path === '/' ? [] : [{ href: '/', text: 'Home' }]),
    ...(parts.map ? [{ href: '/map', text: 'Map' }] : []),
    ...(parts.adventures ? [{ href: '/#adventures', text: 'Adventures' }] : []),
    { href: '/#projects', text: 'Projects' },
    { href: '/#about', text: 'About' },
  ].map((item) => ({ ...item, isHere: item.href === path }));

export type NumberShown = { href: string; number: string; text: string };
/** The numbers below the intro; what there is none of is left out. */
export function numbersShown(numbers: Numbers | null | undefined): NumberShown[] {
  if (numbers === null || numbers === undefined) return [];
  const all: [number, string, string, string][] = [
    [numbers.countryCount, 'country', 'countries', '/map?view=places'],
    [numbers.townCount, 'town', 'towns', '/map?view=places'],
    [numbers.summitCount, 'summit', 'summits', '/map?view=summits'],
  ];
  return all.filter(([n]) => n > 0).map(([n, one, more, href]) => ({ href, number: count(n), text: n === 1 ? one : more }));
}

/** `color`: of a trail, as on the maps; undefined when that is not known. */
export type Opening = { name: string; text: string | null; color?: string };

/** What the server already knows when it hands out a page, as JSON in it: the app starts with it. What is missing it asks itself. */
export type PageData = {
  adventures?: Adventure[];
  numbers?: Numbers | null;
  /** What is at the address of an adventure's page. */
  address?: Address;
  /** What is known of it before the adventure itself has loaded: its name and text are in the page. */
  opening?: Opening;
  /** Nothing is at this address. */
  isMissing?: true;
};
export const PAGE_DATA_ID = 'page-data';
