import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it, vi } from 'vitest';
import { SITE } from '../content/site.ts';
import { UNWRITTEN, WRITTEN } from '../mock/texts.ts';
import { publicApi } from './api.ts';
import { escaped } from './html.ts';
import { metrics } from './metrics.ts';
import { readOperations } from './operations.ts';
import { createSite } from './site.ts';

/** The server over HTTP, with a stand-in for the public API that answers what a test gives it. */
const operations = readOperations('operations');
/** The owner's, whoever that is, as it is in HTML. */
const NAME = escaped(SITE.name);
const nameOf = Object.fromEntries(Object.entries(operations).map(([name, { id }]) => [id, name]));
const TEMPLATE = '<head><!--head--></head><body><div id="root"><!--first--></div></body>';
const TRIP = { name: 'Owl Rock', text: 'Up and down.', from: '2026-05-01', to: '2026-05-03', distanceMeters: 48_600, preview: 'https://site.test/pictures/aa/preview' };
const head = (more = {}) => ({ publicAddress: { slug: 'owl-rock', kind: 'TRIP' }, publicTrip: TRIP, publicTrail: null, publicLakePage: null, ...more });
const adventures = { publicAdventures: [{ slug: 'owl-rock' }, { slug: 'lantern-way' }] };
const numbers = { publicPlaces: { countryCount: 2, townCount: 1200, summitCount: 1 } };
const SUMS = { count: 9, distanceMeters: 716_700 };
const LAKE = { name: 'Around Mirror Lake', text: null, sums: SUMS, preview: 'https://site.test/pictures/cc/preview' };
const lakes = {
  publicLakes: { title: 'Two lakes', text: 'Near <Northtown>.', lakes: [{ name: 'Mirror Lake', sums: SUMS }, { name: 'Fog Mere', sums: { count: 0 } }] },
  publicLakePages: [{ slug: 'around-mirror-lake', name: 'Around Mirror Lake', text: null, preview: LAKE.preview }],
};
const noLakes = { publicLakes: null, publicLakePages: [] };
const plans = { publicPlans: [{ name: 'Over Goose Saddle', summary: null, month: '2027-09', distanceMeters: 0 }] };

const SUM = { variant: null, carriedGrams: 1315, wornGrams: 0, carriedNotWeighed: 1, wornNotWeighed: 0 };
const LINE = { name: 'Tent', brand: 'Nordal', model: 'Owl 1', part: 'poles', about: 'Dry in <any> rain.', quantity: 1, weight: { grams: 1240, from: 'MAKER' }, bag: 'Frame bag', variant: null, isWorn: false, officialLink: null, picture: null, kitSlug: null };
const LISTED = { slug: 'weekend-by-bike', name: 'Weekend by bike', text: 'Two nights out.', describes: null, facts: [], variants: [], sums: [SUM], photos: [] };
const KIT = { ...LISTED, groups: [{ name: 'Sleeping', sums: [SUM], lines: [LINE, { ...LINE, name: 'Cup', brand: null, model: null, part: null, about: null, quantity: 2, weight: null }] }], bags: [] };
const kits = { publicKits: [LISTED, { ...LISTED, slug: 'a-day-on-foot', name: 'A day on foot' }] };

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
async function site(answers: Answers, { isIndexed = false, timeoutMs = 2000, hangs = false, texts = WRITTEN } = {}) {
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
    siteUrl: 'https://site.test', isIndexed, texts, metrics: counts, template: () => TEMPLATE,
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
  const { get, asked } = await site({ adventures, numbers, kits, plans, lakes });
  const { status, headers, text } = await get('/');
  expect(status).toBe(200);
  expect(headers['cache-control']).toBe('no-cache');
  expect(text).toContain(`<title>${NAME}</title>`);
  expect(text).toContain('<link rel="canonical" href="https://site.test/" />');
  expect(text).toMatch(/<\/h1>.*<b class="num">1\u202f200<\/b>towns/);
  expect(text).toContain('<a href="/map">Map</a><a href="/#adventures">Adventures</a><a href="/gear">Gear</a><a href="/#projects">Projects</a><a href="/#about">About</a></nav>');
  expect(text).toContain(`<h1>${NAME}</h1><p><span>Slow ways to the sea,</span> <span>and small programs for the evenings.</span></p>`);
  expect(text).toContain(`<meta name="description" content="${WRITTEN.intro}" />`);
  expect(dataIn(text)).toEqual({ texts: WRITTEN, adventures: adventures.publicAdventures, numbers: numbers.publicPlaces, kits: kits.publicKits, plans: plans.publicPlans, lakes });

  await Promise.all([get('/'), get('/map'), get('/sources')]);
  expect(asked.map((a) => a.name).sort()).toEqual(['adventures', 'kits', 'lakes', 'numbers', 'plans']);
});

it('hands out the home page as it is without the trips still to come and the lakes when it gets no answer about them', async () => {
  const [without, none] = [await site({ adventures, numbers, kits }), await site({ adventures, numbers, kits, plans: { publicPlans: [] }, lakes: noLakes })];
  const { status, text } = await without.get('/');
  expect(status).toBe(200);
  expect(dataIn(text)).toEqual({ texts: WRITTEN, adventures: adventures.publicAdventures, numbers: numbers.publicPlaces, kits: kits.publicKits });
  const first = (html: string) => html.slice(html.indexOf('<body>'));
  expect(first((await none.get('/')).text)).toBe(first(text));
  // no other page needs them
  const { get, asked } = await site({ adventures, numbers, kits, head: head(), plans, lakes });
  for (const path of ['/map', '/sources', '/gear', '/adventures/owl-rock', '/nothing']) {
    const data = dataIn((await get(path)).text);
    expect([data.plans, data.lakes], path).toEqual([undefined, undefined]);
  }
  expect(asked.map((a) => a.name)).not.toEqual(expect.arrayContaining(['plans']));
  expect(asked.map((a) => a.name)).not.toEqual(expect.arrayContaining(['lakes']));
});

it('leaves out what the owner has not written', async () => {
  const { get } = await site({ adventures, numbers, kits, head: head() }, { texts: UNWRITTEN });
  const { text } = await get('/');
  expect(text).toContain('<a href="/gear">Gear</a></nav>');
  expect(text).toContain(`<h1>${NAME}</h1><div class="numbers">`);
  for (const path of ['/', '/map', '/nothing']) expect((await get(path)).text, path).not.toMatch(/<meta (name|property)="(og:)?description"/);
  expect((await get('/adventures/owl-rock')).text).toContain('<a href="/gear">Gear</a></nav>');
  // and with nothing on the site either there is no menu
  const bare = (await (await site({ adventures: { publicAdventures: [] }, numbers: { publicPlaces: null }, kits: { publicKits: [] } }, { texts: UNWRITTEN })).get('/')).text;
  expect(bare).toContain(`<header class="hero is-bare"><div class="intro" id="content"><h1>${NAME}</h1></div></header>`);
});

it('says in the header what an adventure is', async () => {
  const { get, asked } = await site({ head: head(), kits });
  const { status, text } = await get('/adventures/owl-rock?day=2');
  expect(status).toBe(200);
  // and the kits, for the menu
  expect(asked).toEqual(expect.arrayContaining([{ name: 'head', variables: { slug: 'owl-rock' } }, { name: 'kits', variables: {} }]));
  expect(asked).toHaveLength(2);
  expect(text).toContain(`<title>Owl Rock · ${NAME}</title>`);
  expect(text).toContain(`<meta property="og:title" content="Owl Rock · ${NAME}" />`);
  expect(text).toContain('<meta property="og:description" content="Up and down." />');
  expect(text.match(/<meta property="og:image.*?>/g)).toEqual([
    '<meta property="og:image" content="https://site.test/pictures/aa/preview" />', '<meta property="og:image:type" content="image/jpeg" />',
    '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />',
  ]);
  expect(text).toContain('<meta name="twitter:card" content="summary_large_image" />');
  expect(text).toContain('<meta property="og:url" content="https://site.test/adventures/owl-rock" />');
  expect(text).toContain('<h1>Owl Rock</h1><p>Up and down.</p>');
  expect(dataIn(text)).toEqual({ texts: WRITTEN, kits: kits.publicKits, address: { slug: 'owl-rock', kind: 'TRIP' }, opening: { name: 'Owl Rock', text: 'Up and down.' } });
});

it('describes an adventure without a text by its numbers', async () => {
  const trip = await site({ head: head({ publicTrip: { ...TRIP, text: null, preview: null } }) });
  const { text } = await trip.get('/adventures/owl-rock');
  expect(text).toContain('content="1 to 3 May 2026, 49 km."');
  expect(text).not.toContain('og:image');
  expect(text).toContain('<meta name="twitter:card" content="summary" />');
  const trail = await site({ head: head({ publicTrip: null, publicTrail: { name: 'The Lantern Way', text: ' ', distanceMeters: 125_000, doneMeters: 64_600, preview: null } }) });
  expect((await trail.get('/adventures/owl-rock')).text).toContain('content="52% of 125 km done."');
});

it('escapes what the owner wrote, wherever it is put', async () => {
  const name = `</title><script>alert("1")</script> & 'you' $& $'`;
  const { get } = await site({ head: head({ publicTrip: { ...TRIP, name, text: name } }), adventures: { publicAdventures: [{ slug: 'a', name: `</script><script>alert(1)</script>\u2028` }] }, numbers });
  const { text } = await get('/adventures/owl-rock');
  const safe = '&lt;/title&gt;&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt; &amp; &#39;you&#39; $&amp; $&#39;';
  expect(text).toContain(`<title>${safe} · ${NAME}</title>`);
  expect(text).toContain(`<h1>${safe}</h1>`);
  expect(text).not.toContain('<script>alert');
  const home = (await get('/')).text;
  expect(home).not.toContain('<script>alert');
  expect(home.match(/<\/script>/g)).toHaveLength(1);
  expect(dataIn(home).adventures[0].name).toBe(`</script><script>alert(1)</script>\u2028`);
});

it('answers 404 for what is not there', async () => {
  const { get, asked } = await site({ head: head({ publicAddress: null, publicTrip: null }), kit: { publicKit: null }, adventures, numbers, kits });
  const unknown = await get('/adventures/never-was');
  expect(unknown.status).toBe(404);
  expect(unknown.text).toContain(`<title>Not found · ${NAME}</title>`);
  expect(unknown.text).not.toContain('canonical');
  expect(dataIn(unknown.text).isMissing).toBe(true);
  const gear = await get('/gear/never-was');
  expect([gear.status, dataIn(gear.text).isMissing]).toEqual([404, true]);
  asked.length = 0;
  for (const path of ['/trips', '/gear/NOT', '/gear/a/b', `/gear/${'0a'.repeat(16)}/small`, '/adventures/NOT', '/adventures/%2e%2e', '//evil.test/map', '/index.html', '/../package.json']) expect((await get(path)).status, path).toBe(404);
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

it('says in the header what a kit is, and has all of it as a plain list', async () => {
  const { get, asked } = await site({ kit: { publicKit: KIT }, kits, adventures, numbers });
  const { status, text } = await get('/gear/weekend-by-bike');
  expect(status).toBe(200);
  expect(asked).toContainEqual({ name: 'kit', variables: { slug: 'weekend-by-bike' } });
  expect(text).toContain(`<title>Weekend by bike · ${NAME}</title>`);
  expect(text).toContain('<meta property="og:description" content="Two nights out." />');
  expect(text).toContain('<link rel="canonical" href="https://site.test/gear/weekend-by-bike" />');
  // its pictures are WebP, and a preview has to be something else
  expect(text).not.toContain('og:image');
  expect(text).toContain('<h1>Gear<span class="unseen">: Weekend by bike</span></h1>');
  expect(text).toContain('<a href="/gear/weekend-by-bike" aria-current="page">Weekend by bike</a><a href="/gear/a-day-on-foot">A day on foot</a>');
  expect(text).toContain('<a href="/gear" aria-current="true">Gear</a>');
  expect(text).toContain('<p class="lead">Two nights out.</p>');
  expect(text).toContain('<p>1.32 kg +, 1 not weighed yet</p>');
  expect(text).toContain('<li><b>Tent</b> Nordal Owl 1, poles, Frame bag <span class="num">about 1.24 kg</span><p>Dry in &lt;any&gt; rain.</p></li><li><b>Cup</b> 2 pieces, Frame bag</li>');
  expect(dataIn(text).kit).toEqual(KIT);
});

it('describes a kit without a text by what is in it', async () => {
  const describedAs = async (more: object) => /name="description" content="(.*?)"/.exec((await (await site({ kit: { publicKit: { ...KIT, text: null, ...more } } })).get('/gear/weekend-by-bike')).text)![1];
  expect(await describedAs({})).toBe('Sleeping: 1.32 kg +, 1 not weighed yet.');
  const bike = { name: 'Heron', brand: 'Cogsworth', model: 'Gravel 3', weight: { grams: 9800, from: 'SCALE' }, about: null, officialLink: null, picture: null, packedIn: [] };
  expect(await describedAs({ describes: bike })).toBe('Heron, Cogsworth Gravel 3: 9.8 kg.');
});

it('lists the kits, and has no such page without one', async () => {
  const { status, text } = await (await site({ kits, adventures, numbers })).get('/gear');
  expect(status).toBe(200);
  expect(text).toContain(`<title>Gear · ${NAME}</title>`);
  expect(text).toContain('content="What I take along, and what it weighs: Weekend by bike, A day on foot."');
  expect(text).toContain('<h2><a href="/gear/a-day-on-foot">A day on foot</a></h2><p>1.32 kg +, 1 not weighed yet</p><p>Two nights out.</p>');
  const none = await site({ kits: { publicKits: [] }, adventures, numbers });
  expect((await none.get('/gear')).status).toBe(404);
  expect((await none.get('/')).text).not.toContain('href="/gear');
  // not known is not none
  expect((await (await site({ adventures, numbers })).get('/gear')).status).toBe(200);
});

it('leads an earlier address of a kit to the one it has now', async () => {
  const { status, headers } = await (await site({ kit: { publicKit: KIT }, kits })).get('/gear/two-nights?a=1');
  expect([status, headers.location, headers['cache-control']]).toEqual([301, '/gear/weekend-by-bike?a=1', 'public, max-age=300']);
});

it('goes out with the general title when the API fails', async () => {
  const { get } = await site({});
  const home = await get('/');
  expect(home.status).toBe(200);
  expect(home.text).toContain(`<h1>${NAME}</h1>`);
  expect(dataIn(home.text)).toEqual({ texts: WRITTEN });
  expect((await get('/map')).status).toBe(200);
  const adventure = await get('/adventures/owl-rock');
  expect(adventure.status).toBe(503);
  expect(adventure.headers['retry-after']).toBe('60');
  expect(adventure.text).toContain(`<title>${NAME}</title>`);
  expect(dataIn(adventure.text)).toEqual({ texts: WRITTEN });
  const kit = await get('/gear/weekend-by-bike');
  expect([kit.status, kit.headers['retry-after']]).toEqual([503, '60']);
  expect(kit.text).toContain(`<title>${NAME}</title>`);
});

it('does not wait for an API that says nothing', async () => {
  const { get, asked } = await site({}, { hangs: true, timeoutMs: 150 });
  const start = performance.now();
  expect((await get('/')).status).toBe(200);
  expect(performance.now() - start).toBeLessThan(1000);
  // and the next visitor does not wait again
  await get('/');
  expect(asked).toHaveLength(5);
  expect((await get('/health')).text).toBe('{"status":"ok"}\n');
});

it('keeps what the home page needs, however many addresses are made up', async () => {
  const { get, asked } = await site({ head: head({ publicAddress: null, publicTrip: null }), kit: { publicKit: null }, adventures, numbers, kits });
  await get('/');
  for (let i = 0; i < 250; i++) await get(`/${i % 2 === 0 ? 'adventures' : 'gear'}/made-up-${i}`);
  await get('/');
  expect(asked.filter((a) => a.name !== 'head' && a.name !== 'kit').map((a) => a.name).sort()).toEqual(['adventures', 'kits', 'lakes', 'numbers', 'plans']);
});

it('asks only so much at once for addresses, and says to come back', async () => {
  const { get, asked } = await site({}, { hangs: true, timeoutMs: 1000 });
  const answers = await Promise.all(Array.from({ length: 40 }, (_, i) => get(`/adventures/made-up-${i}`)));
  expect(answers.every((a) => a.status === 503 && a.headers['retry-after'] === '60')).toBe(true);
  const heads = () => asked.filter((a) => a.name === 'head');
  expect(heads()).toHaveLength(10);
  expect((await get('/metrics')).text).toContain('site_api_questions_total{operation="head",outcome="refused"} 30');
  // and one that was turned away is asked for the next time
  await get('/adventures/made-up-39');
  expect(heads()).toHaveLength(11);
});

it('says in the header what a lake with its laps is', async () => {
  const ofLake = (more = {}) => head({ publicAddress: { slug: 'around-mirror-lake', kind: 'LAKE' }, publicTrip: null, publicLakePage: { ...LAKE, ...more } });
  const { get, asked } = await site({ head: ofLake(), kits, adventures });
  const { status, text } = await get('/adventures/around-mirror-lake');
  expect(status).toBe(200);
  expect(text).toContain(`<title>Around Mirror Lake · ${NAME}</title>`);
  expect(text).toContain('<meta property="og:description" content="Ridden around 9 times, 717 km in all." />');
  expect(text).toContain('<meta property="og:image" content="https://site.test/pictures/cc/preview" />');
  expect(text).toContain('<div class="opening"><nav');
  expect(dataIn(text)).toEqual({ texts: WRITTEN, kits: kits.publicKits, address: { slug: 'around-mirror-lake', kind: 'LAKE' }, opening: { name: 'Around Mirror Lake', text: null } });
  // its color is always the same, so the adventures are not asked for
  expect(asked.map((a) => a.name).sort()).toEqual(['head', 'kits']);
  const described = await site({ head: ofLake({ text: 'It took a week once.', preview: null }) });
  const other = (await described.get('/adventures/around-mirror-lake')).text;
  expect(other).toContain('<meta property="og:description" content="It took a week once." />');
  expect(other).not.toContain('og:image');
  expect((await described.get('/adventures/laps-of-mirror-lake?a=1')).headers.location).toBe('/adventures/around-mirror-lake?a=1');
});

it('hands out the list of lakes, and has no such page without it', async () => {
  const { status, text } = await (await site({ lakes, adventures, numbers, kits })).get('/lakes');
  expect(status).toBe(200);
  expect(text).toContain(`<title>Two lakes · ${NAME}</title>`);
  expect(text).toContain('<meta property="og:description" content="Near &lt;Northtown&gt;." />');
  expect(text).toContain('<link rel="canonical" href="https://site.test/lakes" />');
  // the picture of a lake with a page
  expect(text).toContain('<meta property="og:image" content="https://site.test/pictures/cc/preview" />');
  expect(text).toContain('<h1>Two lakes</h1><p>Near &lt;Northtown&gt;.</p>');
  // and nothing new in the menu
  expect(text).toContain('<a href="/">Home</a><a href="/map">Map</a><a href="/#adventures">Adventures</a><a href="/gear">Gear</a><a href="/#projects">Projects</a>');
  expect(dataIn(text).lakes).toEqual(lakes);
  const alone = { ...lakes, publicLakes: { ...lakes.publicLakes, text: null }, publicLakePages: [] };
  const bare = (await (await site({ lakes: alone, adventures, numbers })).get('/lakes')).text;
  expect(bare).toContain('<meta property="og:description" content="1 of 2 ridden around so far." />');
  expect(bare).not.toContain('og:image');

  for (const none of [noLakes, { ...lakes, publicLakes: null }, { ...lakes, publicLakes: { ...lakes.publicLakes, lakes: [] } }]) expect((await (await site({ lakes: none, adventures, numbers })).get('/lakes')).status).toBe(404);
  const unknown = await (await site({ adventures, numbers })).get('/lakes');
  expect([unknown.status, unknown.headers['retry-after']]).toEqual([503, '60']);
  expect(unknown.text).toContain(`<title>${NAME}</title>`);
  expect(dataIn(unknown.text)).not.toHaveProperty('lakes');
});

it('gives a trail the color it has on the maps, and opens it without', async () => {
  const listed = [{ slug: 'lantern-way', from: '2026-01-01' }, { slug: 'goose-round', from: '2025-01-01' }];
  const trail = { publicAddress: { slug: 'lantern-way', kind: 'TRAIL_ON_FOOT' }, publicTrip: null, publicTrail: { name: 'The Lantern Way', text: null, distanceMeters: 125_000, doneMeters: 0, preview: null } };
  const openingOf = async (answers: Answers) => dataIn((await (await site(answers)).get('/adventures/lantern-way')).text).opening;
  expect(await openingOf({ head: trail, adventures: { publicAdventures: listed } })).toEqual({ name: 'The Lantern Way', text: null, color: '#fb923c' });
  expect(await openingOf({ head: trail })).toEqual({ name: 'The Lantern Way', text: null });
});

it('keeps search engines away until it is told otherwise', async () => {
  const hidden = await site({ adventures, numbers, kits });
  expect((await hidden.get('/')).headers['x-robots-tag']).toBe('noindex');
  // not by keeping them out: then they would never read the `noindex`
  expect((await hidden.get('/robots.txt')).text).toBe('User-agent: *\nAllow: /\n');
  expect((await hidden.get('/sitemap.xml')).status).toBe(404);

  const found = await site({ adventures, numbers, kits, lakes }, { isIndexed: true });
  expect((await found.get('/')).headers['x-robots-tag']).toBeUndefined();
  expect((await found.get('/robots.txt')).text).toBe('User-agent: *\nAllow: /\n\nSitemap: https://site.test/sitemap.xml\n');
  const { text } = await found.get('/sitemap.xml');
  expect([...text.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(
    ['/', '/map', '/adventures/owl-rock', '/adventures/lantern-way', '/adventures/around-mirror-lake', '/lakes', '/gear', '/gear/weekend-by-bike', '/gear/a-day-on-foot', '/sources'].map((p) => `https://site.test${p}`));
});

it('has no sitemap while it does not know the adventures, the lakes or the kits', async () => {
  for (const answers of [{ numbers, kits, lakes }, { numbers, adventures, lakes }, { numbers, adventures, kits }]) expect((await (await site(answers, { isIndexed: true })).get('/sitemap.xml')).status).toBe(503);
  const without = await site({ adventures, numbers, kits: { publicKits: [] }, lakes: noLakes }, { isIndexed: true });
  expect((await without.get('/sitemap.xml')).text).not.toMatch(/gear|lake/);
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
