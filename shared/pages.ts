import type { Texts } from '../content/site.ts';
import type { Address, Adventure, Answers, Kit, KitListed, Numbers, Plan } from './answers.ts';
import { count } from './words.ts';

/** The site's addresses and what is the same on every page: the server and the app both go by this. */
export type Page = { name: 'home' } | { name: 'map' } | { name: 'sources' } | { name: 'lakes' } | { name: 'adventure'; slug: string } | { name: 'gear' } | { name: 'kit'; slug: string } | { name: 'unknown' };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The page at an address; a slash too many at its end is forgiven. */
export function pageOf(pathname: string): Page {
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (path === '/') return { name: 'home' };
  if (path === '/map') return { name: 'map' };
  if (path === '/sources') return { name: 'sources' };
  if (path === LAKES_PATH) return { name: 'lakes' };
  if (path === '/gear') return { name: 'gear' };
  const [, of, slug] = /^\/(adventures|gear)\/([^/]+)$/.exec(path) ?? [];
  if (slug === undefined || slug.length > 80 || !SLUG.test(slug)) return { name: 'unknown' };
  return { name: of === 'gear' ? 'kit' : 'adventure', slug };
}

export const LAKES_PATH = '/lakes';
export const adventurePath = (slug: string): string => `/adventures/${slug}`;
export const kitPath = (slug: string): string => `/gear/${slug}`;

/** Which parts there are: one without anything in it is on no page and in no menu. */
export type Parts = { map: boolean; adventures: boolean; gear: boolean; projects: boolean; about: boolean };

export const partsOf = (adventures: Adventure[] | undefined, numbers: Numbers | null | undefined, kits: KitListed[] | undefined, texts: Texts): Parts => ({
  map: (numbers ?? null) !== null || (adventures ?? []).length > 0,
  adventures: (adventures ?? []).length > 0,
  gear: (kits ?? []).length > 0,
  projects: texts.projects.length > 0,
  about: texts.about.length > 0,
});

/** `current`: where one is, as `aria-current` has it: this page, or (`true`) one below it. */
export type MenuItem = { href: string; text: string; current?: 'page' | 'true' };
const currentOf = (href: string, path: string): MenuItem['current'] => (href === path ? 'page' : href !== '/' && path.startsWith(`${href}/`) ? 'true' : undefined);
/** The menu of the page at a path. */
export const menuOf = (parts: Parts, path: string): MenuItem[] =>
  [
    ...(path === '/' ? [] : [{ href: '/', text: 'Home' }]),
    ...(parts.map ? [{ href: '/map', text: 'Map' }] : []),
    ...(parts.adventures ? [{ href: '/#adventures', text: 'Adventures' }] : []),
    ...(parts.gear ? [{ href: '/gear', text: 'Gear' }] : []),
    ...(parts.projects ? [{ href: '/#projects', text: 'Projects' }] : []),
    ...(parts.about ? [{ href: '/#about', text: 'About' }] : []),
  ].map((item) => ({ ...item, current: currentOf(item.href, path) }));

/** The kits beside the title of each page about gear. Those about a bike are together on /gear, so they have one tab; one tab alone is none. */
export function tabsOf(kits: KitListed[], slug: string | null): MenuItem[] {
  const bikes = kits.filter((k) => k.describes !== null);
  const isOneTab = bikes.length > 1;
  const tabs = kits.filter((k) => !isOneTab || k.describes === null).map((k): MenuItem => ({ href: kitPath(k.slug), text: k.name, current: k.slug === slug ? 'page' : undefined }));
  if (isOneTab) tabs.push({ href: '/gear#bikes', text: 'Bikes', current: bikes.some((k) => k.slug === slug) ? 'true' : undefined });
  return tabs.length > 1 ? tabs : [];
}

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
  /** The owner's own words: in every page, as the menu goes by them. */
  texts: Texts;
  adventures?: Adventure[];
  /** Only in the home page. */
  plans?: Plan[];
  /** In the home page and in that of their list. */
  lakes?: Answers['lakes'];
  numbers?: Numbers | null;
  kits?: KitListed[];
  /** What is at the address of a kit's page. */
  kit?: Kit;
  /** What is at the address of an adventure's page. */
  address?: Address;
  /** What is known of it before the adventure itself has loaded: its name and text are in the page. */
  opening?: Opening;
  /** Nothing is at this address. */
  isMissing?: true;
};
export const PAGE_DATA_ID = 'page-data';
