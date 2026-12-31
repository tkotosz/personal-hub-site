import type { IncomingMessage, ServerResponse } from 'node:http';
import { SITE } from '../content/site.ts';
import { TRAIL_SOURCES } from '../content/trails.ts';
import { adventurePath, pageOf, partsOf, type Page, type PageData, type Parts } from '../shared/pages.ts';
import type { Ask } from './api.ts';
import type { File } from './files.ts';
import { aboutAdventure, escaped, firstOfHome, firstOfPage, general, pageHtml, type About } from './html.ts';
import type { Metrics } from './metrics.ts';

export type SiteSettings = {
  /** The site's own address, without a slash at its end. */
  siteUrl: string;
  /** Whether search engines may show it. */
  isIndexed: boolean;
  ask: Ask;
  files: Map<string, File>;
  /** index.html, with the marks of html.ts in it. */
  template: (path: string) => string | Promise<string>;
  metrics: Metrics;
  /** Off only for Vite's development server, which writes scripts into the page. */
  hasPolicy?: boolean;
};
type Answer = { status: number; headers?: Record<string, string>; body: string | Buffer };

/** Scripts, pictures and answers from here only; besides that nothing but the map's background. */
const TILES = new URL(SITE.mapStyle).origin;
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  // MapLibre's worker, and the pictures it makes for itself
  "worker-src 'self' blob:",
  "img-src 'self' data: blob:",
  `connect-src 'self' ${TILES}`,
  "style-src 'self'",
  "font-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const HTML = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' };
const TEXT = { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' };
const NOT_FOUND: Answer = { status: 404, headers: { ...TEXT, 'Cache-Control': 'no-store' }, body: 'Not found\n' };

/** Answers every request to the site but those to the public API and its pictures, which the proxy leads elsewhere. */
export function createSite({ siteUrl, isIndexed, ask, files, template, metrics, hasPolicy = true }: SiteSettings) {
  const common: Record<string, string> = {
    ...(hasPolicy ? { 'Content-Security-Policy': POLICY } : {}),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
    ...(isIndexed ? {} : { 'X-Robots-Tag': 'noindex' }),
  };

  /** Said once for each: the owner can put a trail on the site, or give it another address, without a release of the site. */
  const unnamed = new Set<string>();
  function warnOfUnnamed(adventures: { slug: string; kind: string }[]): void {
    for (const { slug, kind } of adventures) {
      if (kind === 'TRIP' || Object.hasOwn(TRAIL_SOURCES, slug) || unnamed.has(slug)) continue;
      unnamed.add(slug);
      console.log(JSON.stringify({ service: 'site', level: 'warning', message: 'A trail on the site has no entry in content/trails.ts: its page does not name who made it', slug }));
    }
  }

  async function known(): Promise<{ data: PageData; parts: Parts }> {
    const [adventures, numbers] = await Promise.all([ask('adventures'), ask('numbers')]);
    warnOfUnnamed(adventures?.publicAdventures ?? []);
    const data: PageData = { adventures: adventures?.publicAdventures, numbers: numbers?.publicPlaces };
    return { data, parts: partsOf(data.adventures, data.numbers) };
  }
  const page = async (status: number, path: string, about: About, first: string, data: PageData, headers = {}): Promise<Answer> => ({
    status, headers: { ...HTML, ...headers }, body: pageHtml(await template(path), { about, first, data, siteUrl }),
  });
  async function missing(path: string): Promise<Answer> {
    const { data, parts } = await known();
    return page(404, path, general(null, 'Not found'), firstOfPage(parts, path, 'Not found', 'There is nothing at this address.'), { ...data, isMissing: true });
  }

  async function adventure(slug: string, path: string, search: string): Promise<Answer> {
    // whoever looks at an adventure has these parts
    const parts: Parts = { map: true, adventures: true };
    const head = await ask('head', { slug });
    // The page still opens and asks for itself. The status tells a search engine to come back instead of keeping this title.
    if (head === undefined) return page(503, path, general(null), firstOfPage(parts, path, SITE.name, null), {}, { 'Retry-After': '60' });
    const address = head.publicAddress;
    if (address === null) return missing(path);
    // Kept only a while: an adventure can be given back a name it had.
    if (address.slug !== slug) return { status: 301, headers: { Location: `${adventurePath(address.slug)}${search}`, 'Cache-Control': 'public, max-age=300' }, body: '' };
    const about = aboutAdventure(head, adventurePath(slug));
    if (about === null) return missing(path);
    warnOfUnnamed([address]);
    const it = (head.publicTrip ?? head.publicTrail)!;
    return page(200, path, about, firstOfPage(parts, path, it.name, it.text), { address, opening: { name: it.name, text: it.text } });
  }

  async function sitemap(): Promise<Answer> {
    if (!isIndexed) return NOT_FOUND;
    const [adventures, numbers] = await Promise.all([ask('adventures'), ask('numbers')]);
    // a list without the adventures would tell a search engine they are gone
    if (adventures === undefined || numbers === undefined) return { status: 503, headers: { ...TEXT, 'Retry-After': '300' }, body: 'Try again later\n' };
    const { map } = partsOf(adventures.publicAdventures, numbers.publicPlaces);
    const paths = ['/', ...(map ? ['/map'] : []), ...adventures.publicAdventures.map((a) => adventurePath(a.slug)), '/sources'];
    return {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' },
      body: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${escaped(siteUrl + p)}</loc></url>\n`).join('')}</urlset>\n`,
    };
  }

  async function pageAnswer(at: Page, path: string, search: string): Promise<Answer> {
    if (at.name === 'adventure') return adventure(at.slug, path, search);
    if (at.name === 'unknown') return missing(path);
    const { data, parts } = await known();
    if (at.name === 'home') return page(200, path, general('/'), firstOfHome(parts, data), data);
    if (at.name === 'sources') return page(200, path, general('/sources', 'Sources'), firstOfPage(parts, path, 'Sources', null), data);
    // Without an answer nobody knows whether there is a map.
    if (!parts.map && data.adventures !== undefined && data.numbers !== undefined) return missing(path);
    return page(200, path, general('/map', 'Map'), firstOfPage(parts, path, 'Map', null), data);
  }

  async function answered(request: IncomingMessage): Promise<[kind: string, answer: Answer]> {
    // Not `new URL(request.url)`: two slashes at its start would make a host of the path.
    const [path, ...rest] = (request.url ?? '/').split('?');
    const search = rest.length === 0 ? '' : `?${rest.join('?')}`;
    if (request.method !== 'GET' && request.method !== 'HEAD') return ['other', { status: 405, headers: { ...TEXT, Allow: 'GET, HEAD' }, body: 'Only GET\n' }];
    if (path === '/health') return ['health', { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: '{"status":"ok"}\n' }];
    // For the hub's own collector, which asks the container itself; whoever comes through the proxy is a visitor.
    if (path === '/metrics' && request.headers['x-forwarded-for'] === undefined) return ['metrics', { status: 200, headers: { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' }, body: metrics.text() }];
    if (path === '/robots.txt') return ['robots', { status: 200, headers: TEXT, body: isIndexed ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n' }];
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
