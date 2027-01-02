import type { IncomingMessage, ServerResponse } from 'node:http';
import { SITE, type Texts } from '../content/site.ts';
import { colorsOf } from '../shared/colors.ts';
import { listIn } from '../shared/lakes.ts';
import { adventurePath, kitPath, LAKES_PATH, pageOf, partsOf, type Page, type PageData, type Parts } from '../shared/pages.ts';
import type { Ask } from './api.ts';
import type { File } from './files.ts';
import { aboutAdventure, aboutGear, aboutKit, aboutLakes, escaped, firstOfGear, firstOfHome, firstOfKit, firstOfPage, general, pageHtml, type About } from './html.ts';
import type { Metrics } from './metrics.ts';

export type SiteSettings = {
  /** The site's own address, without a slash at its end. */
  siteUrl: string;
  /** Whether search engines may show it. */
  isIndexed: boolean;
  /** The owner's own words. */
  texts: Texts;
  ask: Ask;
  files: Map<string, File>;
  /** index.html, with the marks of html.ts in it. */
  template: (path: string) => string | Promise<string>;
  metrics: Metrics;
  /** Off only for Vite's development server, which writes scripts into the page. */
  hasPolicy?: boolean;
};
type Answer = { status: number; headers?: Record<string, string>; body: string | Buffer };

/** Scripts, pictures, videos and answers from here only; besides that nothing but the map's background. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "worker-src 'self'",
  // those MapLibre makes for itself
  "img-src 'self' data: blob:",
  "media-src 'self'",
  `connect-src 'self' ${SITE.mapTiles}`,
  "style-src 'self'",
  "font-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const HTML = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' };
const TEXT = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' };
const TRY_AGAIN = { 'Retry-After': '60' };
/** To the address it has now. Kept only a while: an adventure or a kit can be given back a name it had. */
const moved = (path: string, search: string): Answer => ({ status: 301, headers: { Location: `${path}${search}`, 'Cache-Control': 'public, max-age=300' }, body: '' });
const NOT_FOUND: Answer = { status: 404, headers: { ...TEXT, 'Cache-Control': 'no-store' }, body: 'Not found\n' };

/** Answers every request to the site but those to the public API and for pictures, which the proxy leads elsewhere. */
export function createSite({ siteUrl, isIndexed, texts, ask, files, template, metrics, hasPolicy = true }: SiteSettings) {
  const common: Record<string, string> = {
    ...(hasPolicy ? { 'Content-Security-Policy': POLICY } : {}),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
    ...(isIndexed ? {} : { 'X-Robots-Tag': 'noindex' }),
  };

  async function known(): Promise<{ data: PageData; parts: Parts }> {
    const [adventures, numbers, kits] = await Promise.all([ask('adventures'), ask('numbers'), ask('kits')]);
    const data: PageData = { texts, adventures: adventures?.publicAdventures, numbers: numbers?.publicPlaces, kits: kits?.publicKits };
    return { data, parts: partsOf(data.adventures, data.numbers, data.kits, texts) };
  }
  const page = async (status: number, path: string, about: About, first: string, data: PageData, headers = {}): Promise<Answer> => ({
    status, headers: { ...HTML, ...headers }, body: pageHtml(await template(path), { about, first, data, siteUrl }),
  });
  async function missing(path: string): Promise<Answer> {
    const { data, parts } = await known();
    return page(404, path, general(texts.intro, null, 'Not found'), firstOfPage(parts, path, 'Not found', 'There is nothing at this address.'), { ...data, isMissing: true });
  }

  async function adventure(slug: string, path: string, search: string): Promise<Answer> {
    const [head, listed] = await Promise.all([ask('head', { slug }), ask('kits')]);
    const kits = listed?.publicKits;
    // whoever looks at an adventure has the first two
    const parts: Parts = { ...partsOf(undefined, undefined, kits, texts), map: true, adventures: true };
    // The page still opens and asks for itself. The status tells a search engine to come back instead of keeping this title.
    if (head === undefined) return page(503, path, general(texts.intro, null), firstOfPage(parts, path, SITE.name, null, 'opening'), { texts, kits }, TRY_AGAIN);
    const address = head.publicAddress;
    if (address === null) return missing(path);
    if (address.slug !== slug) return moved(adventurePath(address.slug), search);
    const about = aboutAdventure(head, adventurePath(slug));
    if (about === null) return missing(path);
    const it = (head.publicTrip ?? head.publicTrail ?? head.publicLakePage)!;
    // A trail has the color it has on the maps, which goes by all of them. The list is kept, so this hardly ever asks.
    const all = address.kind === 'TRIP' || address.kind === 'LAKE' ? undefined : await ask('adventures');
    return page(200, path, about, firstOfPage(parts, path, it.name, it.text, 'opening'), { texts, kits, address, opening: { name: it.name, text: it.text, color: colorsOf(all?.publicAdventures ?? []).get(slug) } });
  }

  async function lakes(path: string): Promise<Answer> {
    const [answer, { data, parts }] = await Promise.all([ask('lakes'), known()]);
    if (answer === undefined) return page(503, path, general(texts.intro, null), firstOfPage(parts, path, SITE.name, null, 'opening'), data, TRY_AGAIN);
    const list = listIn(answer);
    if (list === null) return missing(path);
    return page(200, path, aboutLakes(list, answer.publicLakePages), firstOfPage(parts, path, list.title, list.text, 'opening'), { ...data, lakes: answer });
  }

  async function kit(slug: string, path: string, search: string): Promise<Answer> {
    const [answer, { data, parts }] = await Promise.all([ask('kit', { slug }), known()]);
    if (answer === undefined) return page(503, path, general(texts.intro, null), firstOfPage(parts, path, SITE.name, null), data, TRY_AGAIN);
    const it = answer.publicKit;
    if (it === null) return missing(path);
    if (it.slug !== slug) return moved(kitPath(it.slug), search);
    return page(200, path, aboutKit(it), firstOfKit(parts, path, data.kits ?? [], it), { ...data, kit: it });
  }

  async function sitemap(): Promise<Answer> {
    if (!isIndexed) return NOT_FOUND;
    const [{ data: { adventures, numbers, kits }, parts }, lakes] = await Promise.all([known(), ask('lakes')]);
    // a list without the adventures, the lakes or the kits would tell a search engine they are gone
    if (adventures === undefined || numbers === undefined || kits === undefined || lakes === undefined) return { status: 503, headers: { ...TEXT, 'Retry-After': '300' }, body: 'Try again later\n' };
    const paths = ['/', ...(parts.map ? ['/map'] : []), ...[...adventures, ...lakes.publicLakePages].map((a) => adventurePath(a.slug)), ...(listIn(lakes) === null ? [] : [LAKES_PATH]), ...(parts.gear ? ['/gear'] : []), ...kits.map((k) => kitPath(k.slug)), '/sources'];
    return {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' },
      body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${escaped(siteUrl + p)}</loc></url>\n`).join('')}</urlset>\n`,
    };
  }

  async function pageAnswer(at: Page, path: string, search: string): Promise<Answer> {
    if (at.name === 'adventure') return adventure(at.slug, path, search);
    if (at.name === 'kit') return kit(at.slug, path, search);
    if (at.name === 'lakes') return lakes(path);
    if (at.name === 'unknown') return missing(path);
    if (at.name === 'home') {
      const [{ data, parts }, plans, lakes] = await Promise.all([known(), ask('plans'), ask('lakes')]);
      return page(200, path, general(texts.intro, '/'), firstOfHome(parts, data), { ...data, plans: plans?.publicPlans, lakes });
    }
    const { data, parts } = await known();
    if (at.name === 'sources') return page(200, path, general(texts.intro, '/sources', 'Sources'), firstOfPage(parts, path, 'Sources', null), data);
    if (at.name === 'gear') {
      if (data.kits?.length === 0) return missing(path);
      return page(200, path, data.kits === undefined ? general(texts.intro, '/gear', 'Gear') : aboutGear(data.kits), firstOfGear(parts, path, data.kits ?? []), data);
    }
    // Without an answer nobody knows whether there is a map.
    if (!parts.map && data.adventures !== undefined && data.numbers !== undefined) return missing(path);
    return page(200, path, general(texts.intro, '/map', 'Map'), firstOfPage(parts, path, 'Map', null), data);
  }

  async function answered(request: IncomingMessage): Promise<[kind: string, answer: Answer]> {
    // Not `new URL(request.url)`: two slashes at its start would make a host of the path.
    const [path, ...rest] = (request.url ?? '/').split('?');
    const search = rest.length === 0 ? '' : `?${rest.join('?')}`;
    if (request.method !== 'GET' && request.method !== 'HEAD') return ['other', { status: 405, headers: { ...TEXT, Allow: 'GET, HEAD' }, body: 'Only GET\n' }];
    if (path === '/health') return ['health', { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: '{"status":"ok"}\n' }];
    // For the hub's own collector, which asks the container itself; whoever comes through the proxy is a visitor.
    if (path === '/metrics' && request.headers['x-forwarded-for'] === undefined) return ['metrics', { status: 200, headers: { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' }, body: metrics.text() }];
    // Lets everyone in even while nothing may be indexed: who is kept out never reads `noindex`, and may list an address it was only linked to.
    if (path === '/robots.txt') return ['robots', { status: 200, headers: TEXT, body: `User-agent: *\nAllow: /\n${isIndexed ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ''}` }];
    if (path === '/sitemap.xml') return ['sitemap', await sitemap()];
    const file = files.get(path);
    if (file !== undefined) return ['file', { status: 200, headers: { 'Content-Type': file.type, 'Cache-Control': file.cache }, body: file.body }];
    // a file of an earlier version: a page in its place would only confuse the browser
    if (path.startsWith('/assets/')) return ['file', NOT_FOUND];
    const at = pageOf(path);
    return [at.name, await pageAnswer(at, path, search)];
  }

  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const start = performance.now();
    let kind = 'other';
    let answer: Answer;
    try {
      [kind, answer] = await answered(request);
    } catch (error) {
      console.log(JSON.stringify({ service: 'site', level: 'error', message: 'A request failed', problem: error instanceof Error ? (error.stack ?? error.message) : String(error) }));
      answer = { status: 500, headers: { ...TEXT, 'Cache-Control': 'no-store' }, body: 'Something went wrong\n' };
    }
    const body = Buffer.isBuffer(answer.body) ? answer.body : Buffer.from(answer.body);
    response.writeHead(answer.status, { ...common, ...answer.headers, 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
    metrics.request(kind, answer.status, (performance.now() - start) / 1000);
  };
}
