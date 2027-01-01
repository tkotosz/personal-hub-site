import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it, vi } from 'vitest';
import { publicApi } from './api.ts';
import { metrics } from './metrics.ts';
import { readOperations } from './operations.ts';
import { createSite } from './site.ts';

/** The server over HTTP, with a stand-in for the public API that answers what a test gives it. */
const operations = readOperations('operations');
const nameOf = Object.fromEntries(Object.entries(operations).map(([name, { id }]) => [id, name]));
const TEMPLATE = '<head><!--head--></head><body><div id="root"><!--first--></div></body>';
const PICTURE = { small: 'https://site.test/pictures/aa/small', large: 'https://site.test/pictures/aa/large', width: 1600, height: 1200 };
const TRIP = { name: 'Owl Rock', text: 'Up and down.', from: '2026-05-01', to: '2026-05-03', distanceMeters: 48_600, cover: { picture: PICTURE } };
const head = (more = {}) => ({ publicAddress: { slug: 'owl-rock', kind: 'TRIP' }, publicTrip: TRIP, publicTrail: null, ...more });
const adventures = { publicAdventures: [{ slug: 'owl-rock' }, { slug: 'lantern-way' }] };
const numbers = { publicPlaces: { countryCount: 2, townCount: 1200, summitCount: 1 } };

const open: Server[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const server of open.splice(0)) { server.closeAllConnections(); server.close(); }
});
async function listening(server: Server): Promise<string> {
  open.push(server);
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

type Answers = Record<string, unknown>;
/** `answers`: by query; one that is missing gets an error, `hangs` never gets any. */
async function site(answers: Answers, { isIndexed = false, timeoutMs = 2000, hangs = false } = {}) {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const asked: { name: string; variables: unknown }[] = [];
  const api = await listening(createServer((incoming, response) => {
    const url = new URL(incoming.url!, 'http://api.test');
    const name = nameOf[url.searchParams.get('documentId')!];
    asked.push({ name, variables: JSON.parse(url.searchParams.get('variables')!) });
    if (hangs) return;
    response.end(JSON.stringify(name in answers ? { data: answers[name] } : { errors: [{ message: 'made-up failure' }] }));
  }));
  const counts = metrics();
  const address = await listening(createServer(createSite({
    siteUrl: 'https://site.test', isIndexed, metrics: counts, template: () => TEMPLATE,
    ask: publicApi({ url: `${api}/graphql`, operations, timeoutMs, onAsked: counts.asked }),
    files: new Map([['/assets/app-1a2b.js', { body: Buffer.from('1'), type: 'text/javascript', cache: 'public, max-age=31536000, immutable' }]]),
  })));
  /** By hand: fetch would tidy up an address before it is sent. */
  const get = (path: string, method = 'GET', headers = {}) =>
    new Promise<{ status: number; headers: Record<string, string>; text: string }>((resolve, reject) => {
      request(address, { path, method, headers }, (response) => {
        let text = '';
        response.setEncoding('utf8').on('data', (part) => { text += part; }).on('end', () => resolve({ status: response.statusCode!, headers: response.headers as Record<string, string>, text }));
      }).on('error', reject).end();
    });
  return { get, asked };
}
const dataIn = (html: string) => JSON.parse(/<script type="application\/json" id="page-data">(.*?)<\/script>/s.exec(html)![1]);

it('hands out the home page with name, intro, menu and what the app starts with', async () => {
  const { get, asked } = await site({ adventures, numbers });
  const { status, headers, text } = await get('/');
  expect(status).toBe(200);
  expect(headers['cache-control']).toBe('no-cache');
  expect(text).toContain('<title>Tibor Kotosz</title>');
  expect(text).toContain('<link rel="canonical" href="https://site.test/" />');
  expect(text).toMatch(/<h1>Tibor Kotosz<\/h1>.*<b class="num">1\u202f200<\/b>towns/);
  expect(text).toContain('<a href="/map">Map</a><a href="/#adventures">Adventures</a>');
  expect(dataIn(text)).toEqual({ adventures: adventures.publicAdventures, numbers: numbers.publicPlaces });

  await Promise.all([get('/'), get('/map'), get('/sources')]);
  expect(asked.map((a) => a.name).sort()).toEqual(['adventures', 'numbers']);
});

it('says in the header what an adventure is', async () => {
  const { get, asked } = await site({ head: head() });
  const { status, text } = await get('/adventures/owl-rock?day=2');
  expect(status).toBe(200);
  expect(asked).toEqual([{ name: 'head', variables: { slug: 'owl-rock' } }]);
  expect(text).toContain('<title>Owl Rock · Tibor Kotosz</title>');
  expect(text).toContain('<meta property="og:title" content="Owl Rock · Tibor Kotosz" />');
  expect(text).toContain('<meta property="og:description" content="Up and down." />');
  expect(text).toContain('<meta property="og:image" content="https://site.test/pictures/aa/large" />');
  expect(text).toContain('<meta property="og:url" content="https://site.test/adventures/owl-rock" />');
  expect(text).toContain('<h1>Owl Rock</h1><p>Up and down.</p>');
  expect(dataIn(text)).toEqual({ address: { slug: 'owl-rock', kind: 'TRIP' }, opening: { name: 'Owl Rock', text: 'Up and down.' } });
});

it('describes an adventure without a text by its numbers', async () => {
  const trip = await site({ head: head({ publicTrip: { ...TRIP, text: null, cover: null } }) });
  const { text } = await trip.get('/adventures/owl-rock');
  expect(text).toContain('content="1 to 3 May 2026, 49 km."');
  expect(text).not.toContain('og:image');
  const trail = await site({ head: head({ publicTrip: null, publicTrail: { name: 'The Lantern Way', text: ' ', distanceMeters: 125_000, doneMeters: 64_600, cover: null } }) });
  expect((await trail.get('/adventures/owl-rock')).text).toContain('content="52% of 125 km done."');
});

it('escapes what the owner wrote, wherever it is put', async () => {
  const name = `</title><script>alert("1")</script> & 'you' $& $'`;
  const { get } = await site({ head: head({ publicTrip: { ...TRIP, name, text: name } }), adventures: { publicAdventures: [{ slug: 'a', name: `</script><script>alert(1)</script>\u2028` }] }, numbers });
  const { text } = await get('/adventures/owl-rock');
  const safe = '&lt;/title&gt;&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt; &amp; &#39;you&#39; $&amp; $&#39;';
  expect(text).toContain(`<title>${safe} · Tibor Kotosz</title>`);
  expect(text).toContain(`<h1>${safe}</h1>`);
  expect(text).not.toContain('<script>alert');
  const home = (await get('/')).text;
  expect(home).not.toContain('<script>alert');
  expect(home.match(/<\/script>/g)).toHaveLength(1);
  expect(dataIn(home).adventures[0].name).toBe(`</script><script>alert(1)</script>\u2028`);
});

it('answers 404 for what is not there', async () => {
  const { get, asked } = await site({ head: head({ publicAddress: null, publicTrip: null }), adventures, numbers });
  const unknown = await get('/adventures/never-was');
  expect(unknown.status).toBe(404);
  expect(unknown.text).toContain('<title>Not found · Tibor Kotosz</title>');
  expect(unknown.text).not.toContain('canonical');
  expect(dataIn(unknown.text).isMissing).toBe(true);
  asked.length = 0;
  for (const path of ['/trips', '/adventures/NOT', '/adventures/%2e%2e', '//evil.test/map', '/index.html', '/../package.json']) expect((await get(path)).status, path).toBe(404);
  expect(asked).toEqual([]);
  expect((await get('/assets/app-old.js')).text).toBe('Not found\n');
});

it('answers 404 for an adventure that was taken off between two questions', async () => {
  const { get } = await site({ head: head({ publicTrip: null }), adventures, numbers });
  expect((await get('/adventures/owl-rock')).status).toBe(404);
});

it('has no map page while there is nothing on the map', async () => {
  const { get } = await site({ adventures: { publicAdventures: [] }, numbers: { publicPlaces: null } });
  expect((await get('/map')).status).toBe(404);
  expect((await get('/')).text).not.toContain('/map');
});

it('leads an earlier address to the one it has now', async () => {
  const { get } = await site({ head: head({ publicTrip: null }) });
  const { status, headers } = await get('/adventures/rock-of-owls?day=2');
  expect(status).toBe(301);
  expect(headers.location).toBe('/adventures/owl-rock?day=2');
  // not for good: the adventure may get the old name back
  expect(headers['cache-control']).toBe('public, max-age=300');
});

it('goes out with the general title when the API fails', async () => {
  const { get } = await site({});
  const home = await get('/');
  expect(home.status).toBe(200);
  expect(home.text).toContain('<h1>Tibor Kotosz</h1>');
  expect(dataIn(home.text)).toEqual({});
  expect((await get('/map')).status).toBe(200);
  const adventure = await get('/adventures/owl-rock');
  expect(adventure.status).toBe(503);
  expect(adventure.headers['retry-after']).toBe('60');
  expect(adventure.text).toContain('<title>Tibor Kotosz</title>');
  expect(dataIn(adventure.text)).toEqual({});
});

it('does not wait for an API that says nothing', async () => {
  const { get, asked } = await site({}, { hangs: true, timeoutMs: 150 });
  const start = performance.now();
  expect((await get('/')).status).toBe(200);
  expect(performance.now() - start).toBeLessThan(1000);
  // and the next visitor does not wait again
  await get('/');
  expect(asked).toHaveLength(2);
  expect((await get('/health')).text).toBe('{"status":"ok"}\n');
});

it('keeps what the home page needs, however many addresses are made up', async () => {
  const { get, asked } = await site({ head: head({ publicAddress: null, publicTrip: null }), adventures, numbers });
  await get('/');
  for (let i = 0; i < 250; i++) await get(`/adventures/made-up-${i}`);
  await get('/');
  expect(asked.filter((a) => a.name !== 'head').map((a) => a.name).sort()).toEqual(['adventures', 'numbers']);
});

it('asks only so much at once for addresses, and says to come back', async () => {
  const { get, asked } = await site({}, { hangs: true, timeoutMs: 1000 });
  const answers = await Promise.all(Array.from({ length: 40 }, (_, i) => get(`/adventures/made-up-${i}`)));
  expect(answers.every((a) => a.status === 503 && a.headers['retry-after'] === '60')).toBe(true);
  expect(asked).toHaveLength(10);
  expect((await get('/metrics')).text).toContain('site_api_questions_total{operation="head",outcome="refused"} 30');
  // and one that was turned away is asked for the next time
  await get('/adventures/made-up-39');
  expect(asked).toHaveLength(11);
});

it('gives a trail the color it has on the maps, and opens it without', async () => {
  const listed = [{ slug: 'lantern-way', from: '2026-01-01' }, { slug: 'goose-round', from: '2025-01-01' }];
  const trail = { publicAddress: { slug: 'lantern-way', kind: 'TRAIL_ON_FOOT' }, publicTrip: null, publicTrail: { name: 'The Lantern Way', text: null, distanceMeters: 125_000, doneMeters: 0, cover: null } };
  const openingOf = async (answers: Answers) => dataIn((await (await site(answers)).get('/adventures/lantern-way')).text).opening;
  expect(await openingOf({ head: trail, adventures: { publicAdventures: listed } })).toEqual({ name: 'The Lantern Way', text: null, color: '#fb923c' });
  expect(await openingOf({ head: trail })).toEqual({ name: 'The Lantern Way', text: null });
});

it('keeps search engines away until it is told otherwise', async () => {
  const hidden = await site({ adventures, numbers });
  expect((await hidden.get('/')).headers['x-robots-tag']).toBe('noindex');
  expect((await hidden.get('/robots.txt')).text).toBe('User-agent: *\nDisallow: /\n');
  expect((await hidden.get('/sitemap.xml')).status).toBe(404);

  const found = await site({ adventures, numbers }, { isIndexed: true });
  expect((await found.get('/')).headers['x-robots-tag']).toBeUndefined();
  expect((await found.get('/robots.txt')).text).toContain('Sitemap: https://site.test/sitemap.xml');
  const { text } = await found.get('/sitemap.xml');
  expect([...text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(
    ['/', '/map', '/adventures/owl-rock', '/adventures/lantern-way', '/sources'].map((p) => `https://site.test${p}`));
});

it('has no sitemap while it does not know the adventures', async () => {
  const { get } = await site({ numbers }, { isIndexed: true });
  expect((await get('/sitemap.xml')).status).toBe(503);
});

it('has a strict policy on every answer', async () => {
  const { get } = await site({ adventures, numbers });
  for (const path of ['/', '/nothing', '/assets/app-1a2b.js', '/health']) {
    const { headers } = await get(path);
    expect(headers['content-security-policy']).toMatch(/default-src 'none'; script-src 'self'; worker-src 'self';.*connect-src 'self' https:\/\/tiles\.openfreemap\.org; style-src 'self';/);
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
  }
  expect((await get('/assets/app-1a2b.js')).headers['cache-control']).toBe('public, max-age=31536000, immutable');
});

it('only answers GET and HEAD', async () => {
  const { get } = await site({ adventures, numbers });
  expect((await get('/', 'POST')).status).toBe(405);
  const { status, headers, text } = await get('/', 'HEAD');
  expect([status, text]).toEqual([200, '']);
  expect(Number(headers['content-length'])).toBeGreaterThan(100);
});

it('counts for the hub, not for visitors', async () => {
  const { get } = await site({ adventures, numbers });
  await get('/');
  await get('/adventures/made-up-1');
  const { text } = await get('/metrics');
  expect(text).toContain('site_requests_total{page="home",status="200"} 1');
  expect(text).toContain('site_requests_total{page="adventure",status="503"} 1');
  expect(text).toContain('site_api_questions_total{operation="head",outcome="failed"} 1');
  expect(text).toContain('site_request_duration_seconds_count 2');
  expect(text).not.toContain('made-up');
  expect((await get('/metrics', 'GET', { 'x-forwarded-for': '203.0.113.7' })).status).toBe(404);
});
