import { SITE } from '../content/site.ts';
import type { Answers, Head, Kit, KitListed, Lakes, Line } from '../shared/answers.ts';
import { detailsOf, kitWeight, makeOf, sumShown, weightShown } from '../shared/gear.ts';
import { riddenOf, times } from '../shared/lakes.ts';
import { kitPath, LAKES_PATH, menuOf, numbersShown, PAGE_DATA_ID, tabsOf, type MenuItem, type PageData, type Parts } from '../shared/pages.ts';
import { clausesOf, kilometers, percent, spanOf } from '../shared/words.ts';

/** The places in index.html where the server puts what is of one page. */
export const HEAD_MARK = '<!--head-->';
export const FIRST_MARK = '<!--first-->';

export const escaped = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

/** JSON inside a script element: nothing in it may end the element. */
export const embedded = (data: unknown): string => JSON.stringify(data).replaceAll('<', '\\u003c').replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029');

/** What a page says about itself, to a search engine and to whoever shows a link to it. `preview`: a JPEG as `PREVIEW` has it. */
export type About = { title: string; description: string | null; path: string | null; preview: string | null; isArticle: boolean };
/** What the public API says of each picture for link previews. Only those: not everyone who shows a link can read WebP, as all others are. */
const PREVIEW = { type: 'image/jpeg', width: '1200', height: '630' };

/** `intro`: the owner's sentence about the site, when there is one. */
export const general = (intro: string | null, path: string | null, title: string | null = null): About => ({
  title: title === null ? SITE.name : `${title} · ${SITE.name}`, description: intro, path, preview: null, isArticle: false,
});

const DESCRIPTION = 200;
/** One line, cut after a whole word. */
export function shortened(text: string): string {
  const line = text.replace(/\s+/g, ' ').trim();
  if (line.length <= DESCRIPTION) return line;
  const cut = line.slice(0, DESCRIPTION);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), DESCRIPTION / 2)).replace(/[\s,.;:]+$/, '')}…`;
}

/** Null when there is neither a trip nor a trail nor a lake: it was taken off since. */
export function aboutAdventure({ publicTrip: trip, publicTrail: trail, publicLakePage: lake }: Head, path: string): About | null {
  const it = trip ?? trail ?? lake;
  if (it === null) return null;
  const facts =
    trip !== null
      ? `${spanOf(trip.from, trip.to)}, ${kilometers(trip.distanceMeters)}.`
      : trail !== null
        ? `${percent(trail.doneMeters, trail.distanceMeters)} of ${kilometers(trail.distanceMeters)} done.`
        : `Ridden around ${times(lake!.sums.count)}, ${kilometers(lake!.sums.distanceMeters)} in all.`;
  const text = it.text === null || it.text.trim() === '' ? facts : it.text;
  return { title: `${it.name} · ${SITE.name}`, description: shortened(text), path, preview: it.preview, isArticle: true };
}

/** The list has no picture of its own: it takes the one of a lake with a page. */
export function aboutLakes(list: Lakes, pages: Answers['lakes']['publicLakePages']): About {
  const text = (list.text ?? '').trim() === '' ? `${riddenOf(list)} ridden around so far.` : list.text!;
  return { title: `${list.title} · ${SITE.name}`, description: shortened(text), path: LAKES_PATH, preview: pages.find((p) => p.preview !== null)?.preview ?? null, isArticle: true };
}

export const aboutGear = (kits: KitListed[]): About => ({
  ...general(null, '/gear', 'Gear'), description: shortened(`What I take along, and what it weighs: ${kits.map((k) => k.name).join(', ')}.`),
});

/** Its own text, else what it is and weighs. No picture: a kit has none for previews. */
export function aboutKit(kit: Kit): About {
  const facts = [kit.describes === null ? kit.groups.map((g) => g.name).join(', ') : [kit.describes.name, makeOf(kit.describes)].filter(Boolean).join(', '), kitWeight(kit)];
  const text = (kit.text ?? '').trim() === '' ? `${facts.filter(Boolean).join(': ')}.` : kit.text!;
  return { title: `${kit.name} · ${SITE.name}`, description: shortened(text), path: kitPath(kit.slug), preview: null, isArticle: true };
}

function headOf({ title, description, path, preview, isArticle }: About, siteUrl: string): string {
  const meta = (kind: 'name' | 'property', key: string, content: string) => `<meta ${kind}="${key}" content="${escaped(content)}" />`;
  return [
    `<title>${escaped(title)}</title>`,
    ...(description === null ? [] : [meta('name', 'description', description)]),
    ...(path === null ? [] : [`<link rel="canonical" href="${escaped(siteUrl + path)}" />`, meta('property', 'og:url', siteUrl + path)]),
    meta('property', 'og:type', isArticle ? 'article' : 'website'),
    meta('property', 'og:site_name', SITE.name),
    meta('property', 'og:title', title),
    ...(description === null ? [] : [meta('property', 'og:description', description)]),
    ...(preview === null ? [] : [meta('property', 'og:image', preview), ...Object.entries(PREVIEW).map(([what, is]) => meta('property', `og:image:${what}`, is))]),
    meta('name', 'twitter:card', preview === null ? 'summary' : 'summary_large_image'),
  ].join('\n    ');
}

const links = (items: MenuItem[]): string =>
  items.map(({ href, text, current }) => `<a href="${escaped(href)}"${current === undefined ? '' : ` aria-current="${current}"`}>${escaped(text)}</a>`).join('');
/** The menu as the app draws it (src/Menu.tsx): there before any code runs, and it must not move when the code does. */
const menu = (parts: Parts, path: string): string => {
  const items = menuOf(parts, path);
  return items.length === 0 ? '' : `<nav class="menu" aria-label="Menu">${links(items)}</nav>`;
};

/** The top of the home page as the app draws it (src/pages/Home.tsx), without the map. */
export function firstOfHome(parts: Parts, data: PageData): string {
  const numbers = numbersShown(data.numbers);
  return (
    `<header class="hero${parts.map ? '' : ' is-bare'}">${menu(parts, '/')}<div class="intro" id="content"><h1>${escaped(SITE.name)}</h1>${data.texts.intro === null ? '' : `<p>${clausesOf(data.texts.intro).map((c) => `<span>${escaped(c)}</span>`).join(' ')}</p>`}`
    + (numbers.length === 0 ? '' : `<div class="numbers">${numbers.map(({ href, number, text }) => `<a href="${href}"><b class="num">${number}</b>${text}</a>`).join('')}</div>`)
    + '</div></header>'
  );
}

/** Any other page before its code runs: the menu and what it is about. `opening`: an adventure's, where the kit's view puts them (src/pages/opening.tsx). */
export const firstOfPage = (parts: Parts, path: string, title: string, text: string | null, look: 'plain' | 'opening' = 'plain'): string => {
  const main = `<main class="text-page" id="content"><h1>${escaped(title)}</h1>${text === null ? '' : `<p>${escaped(text)}</p>`}</main>`;
  return look === 'plain' ? menu(parts, path) + main : `<div class="opening">${menu(parts, path)}${main}</div>`;
};

/** The title and the tabs of every page about gear, as the app draws them (src/gear/GearTitle.tsx). */
function gearTitle(kits: KitListed[], kit: Kit | null): string {
  const tabs = tabsOf(kits, kit?.slug ?? null);
  return (
    `<header class="gear-title"><h1>Gear${kit === null ? '' : `<span class="unseen">: ${escaped(kit.name)}</span>`}</h1>`
    + `${tabs.length === 0 ? '' : `<nav class="kit-tabs" aria-label="Kits">${links(tabs)}</nav>`}</header>`
  );
}
/** All that is in the app's page as a plain list, for who has no JavaScript; it shows itself only when the app does not come (`.plain` in src/styles/gear.css). */
const plain = (parts: string[]): string => (parts.length === 0 ? '' : `<div class="plain">${parts.join('')}</div>`);
const link = (href: string, text: string): string => `<a href="${escaped(href)}">${escaped(text)}</a>`;
const paragraph = (text: string | null): string => (text === null || text.trim() === '' ? '' : `<p>${escaped(text)}</p>`);

/** /gear before its code runs: every kit with what it weighs. */
export const firstOfGear = (parts: Parts, path: string, kits: KitListed[]): string =>
  `${menu(parts, path)}${gearTitle(kits, null)}<main class="gear" id="content">${plain(
    kits.map((k) => `<h2>${link(kitPath(k.slug), k.name)}</h2>${paragraph(kitWeight(k))}${paragraph(k.text)}`),
  )}</main>`;

/** A kit before its code runs: the text as the app draws it (src/pages/KitPage.tsx), and everything that is in it. */
export function firstOfKit(parts: Parts, path: string, kits: KitListed[], kit: Kit): string {
  const row = (line: Line) => {
    const details = [makeOf(line), ...detailsOf(line), line.variant, line.isWorn && 'worn', line.bag].filter((x) => typeof x === 'string' && x !== '').join(', ');
    const weight = line.weight === null ? '' : ` <span class="num">${weightShown(line.weight, line.quantity)}</span>`;
    return `<li><b>${line.kitSlug === null ? escaped(line.name) : link(kitPath(line.kitSlug), line.name)}</b>${details === '' ? '' : ` ${escaped(details)}`}${weight}${paragraph(line.about)}</li>`;
  };
  const it = kit.describes;
  const sums = it === null ? kit.sums.map((s) => `${s.variant === null ? '' : `${s.variant}: `}${sumShown(s)}`) : [kitWeight(kit)];
  const list = [
    ...(it === null ? [] : [paragraph(makeOf({ ...it, name: kit.name })), paragraph(kit.text), paragraph(it.about)]),
    ...sums.map(paragraph),
    ...kit.facts.map((f) => `<p>${escaped(f.name)}: ${escaped(f.value)}</p>`),
    ...kit.groups.map((g) => `<h2>${escaped(g.name)}</h2><ul>${g.lines.map(row).join('')}</ul>`),
  ];
  return `${menu(parts, path)}${gearTitle(kits, kit)}<main class="gear" id="content">${it === null && kit.text !== null ? `<p class="lead">${escaped(kit.text)}</p>` : ''}${plain(list)}</main>`;
}

/** The whole page. The parts are put in by a function, as a `$&` in a text means something to `replace`. */
export const pageHtml = (template: string, { about, first, data, siteUrl }: { about: About; first: string; data: PageData; siteUrl: string }): string =>
  template
    .replace(HEAD_MARK, () => `${headOf(about, siteUrl)}\n    <script type="application/json" id="${PAGE_DATA_ID}">${embedded(data)}</script>`)
    .replace(FIRST_MARK, () => first);
