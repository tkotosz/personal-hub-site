import { SITE } from '../content/site.ts';
import type { Head, Picture } from '../shared/answers.ts';
import { menuOf, numbersShown, PAGE_DATA_ID, type PageData, type Parts } from '../shared/pages.ts';
import { kilometers, percent, spanOf } from '../shared/words.ts';

/** The places in index.html where the server puts what is of one page. */
export const HEAD_MARK = '<!--head-->';
export const FIRST_MARK = '<!--first-->';

export const escaped = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

/** JSON inside a script element: nothing in it may end the element. */
export const embedded = (data: unknown): string => JSON.stringify(data).replaceAll('<', '\\u003c').replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029');

/** What a page says about itself, to a search engine and to whoever shows a link to it. */
export type About = { title: string; description: string; path: string | null; picture: Picture | null; isArticle: boolean };

export const general = (path: string | null, title: string | null = null): About => ({
  title: title === null ? SITE.name : `${title} · ${SITE.name}`, description: SITE.intro, path, picture: null, isArticle: false,
});

const DESCRIPTION = 200;
/** One line, cut after a whole word. */
export function shortened(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim();
  if (line.length <= DESCRIPTION) return line;
  const cut = line.slice(0, DESCRIPTION);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), DESCRIPTION / 2)).replace(/[\s,.;:]+$/, '')}…`;
}

/** Null when there is neither a trip nor a trail: it was taken off since. */
export function aboutAdventure({ publicTrip: trip, publicTrail: trail }: Head, path: string): About | null {
  const it = trip ?? trail;
  if (it === null) return null;
  const facts =
    trip !== null
      ? `${spanOf(trip.from, trip.to)}, ${kilometers(trip.distanceMeters)}.`
      : `${percent(trail!.doneMeters, trail!.distanceMeters)} of ${kilometers(trail!.distanceMeters)} done.`;
  const text = it.text === null || it.text.trim() === '' ? facts : it.text;
  return { title: `${it.name} · ${SITE.name}`, description: shortened(text), path, picture: it.cover?.picture ?? null, isArticle: true };
}

function headOf({ title, description, path, picture, isArticle }: About, siteUrl: string): string {
  const meta = (kind: 'name' | 'property', key: string, content: string) => `<meta ${kind}="${key}" content="${escaped(content)}" />`;
  return [
    `<title>${escaped(title)}</title>`,
    meta('name', 'description', description),
    ...(path === null ? [] : [`<link rel="canonical" href="${escaped(siteUrl + path)}" />`, meta('property', 'og:url', siteUrl + path)]),
    meta('property', 'og:type', isArticle ? 'article' : 'website'),
    meta('property', 'og:site_name', SITE.name),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    ...(picture === null ? [] : [meta('property', 'og:image', picture.large ?? picture.small)]),
    meta('name', 'twitter:card', picture === null ? 'summary' : 'summary_large_image'),
  ].join('\n    ');
}

/** The menu as the app draws it (src/Menu.tsx): there before any code runs, and it must not move when the code does. */
const menu = (parts: Parts, path: string): string =>
  `<nav class="menu" aria-label="Menu">${menuOf(parts, path).map(({ href, text, isHere }) => `<a href="${href}"${isHere ? ' aria-current="page"' : ''}>${text}</a>`).join('')}</nav>`;

/** The top of the home page as the app draws it (src/pages/Home.tsx), without the map. */
export function firstOfHome(parts: Parts, data: PageData): string {
  const numbers = numbersShown(data.numbers);
  return (
    `<header class="hero${parts.map ? '' : ' is-bare'}">${menu(parts, '/')}<div class="intro" id="content"><h1>${escaped(SITE.name)}</h1><p>${escaped(SITE.intro)}</p>`
    + (numbers.length === 0 ? '' : `<div class="numbers">${numbers.map(({ href, number, text }) => `<a href="${href}"><b class="num">${number}</b>${text}</a>`).join('')}</div>`)
    + '</div></header>'
  );
}

/** Any other page before its code runs: the menu and what it is about. `opening`: an adventure's, where the kit's view puts them (src/pages/AdventurePage.tsx). */
export const firstOfPage = (parts: Parts, path: string, title: string, text: string | null, look: 'plain' | 'opening' = 'plain'): string => {
  const main = `<main class="text-page" id="content"><h1>${escaped(title)}</h1>${text === null ? '' : `<p>${escaped(text)}</p>`}</main>`;
  return look === 'plain' ? menu(parts, path) + main : `<div class="opening">${menu(parts, path)}${main}</div>`;
};

/** The whole page. The parts are put in by a function, as a `$&` in a text means something to `replace`. */
export const pageHtml = (template: string, { about, first, data, siteUrl }: { about: About; first: string; data: PageData; siteUrl: string }): string =>
  template
    .replace(HEAD_MARK, () => `${headOf(about, siteUrl)}\n    <script type="application/json" id="${PAGE_DATA_ID}">${embedded(data)}</script>`)
    .replace(FIRST_MARK, () => first);
