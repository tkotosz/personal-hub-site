// The home page: what is there before any code runs, every part with something in it, and the states with less.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { SITE } from '../../content/site.ts';
import { fits, mapThere, open, PHONE, setUp, slow, SMALL, WIDE } from './app.mjs';

setUp();
/** MapLibre and its worker. */
const mapFiles = (requests) => requests.map((u) => u.pathname).filter((p) => /LiveMap|maplibre/.test(p));
const headings = (page) => page.locator('h2, h3').allTextContents();

for (const [name, viewport] of [['phone', PHONE], ['desktop', WIDE]]) {
  test(`every part on a ${name}`, async (t) => {
    const { page } = await open(t, '/', { viewport, reducedMotion: 'reduce' });
    await mapThere(page);
    await fits(page, 'the home page');
    assert.deepEqual(await headings(page), [
      'Under way', 'Winter on the Heron Coast', 'The Lantern Way', 'The Goose Round', 'Finished', 'Up Kettle Hill in a Day', 'The Copper Kettle Way', 'The Duck Round',
      'Around Mirror Lake', 'Eight lakes worth riding around', 'Planned', 'The Long Way to Quince', 'Three Ponds and a Ferry', 'Over Goose Saddle', 'Projects', 'Kettle Timer', 'Owl Counter', 'About',
    ]);
    const map = page.getByRole('region', { name: 'Map of everywhere I have been' });
    await map.locator('.adventure-label:visible').first().waitFor();
    // six adventures, and the lakes as one
    assert.equal(await map.locator('.adventure-label').count(), 7);
    // the first adventure looks in below the map
    assert.ok((await page.locator('#adventures').boundingBox()).y < viewport.height);
    const lantern = page.locator('.progress').first();
    for (const text of ['52%', '65 of 125 km', '3 of 6 stages, 6 of 10 stamping points passed', 'Last time, 18 April 2026', 'Next, stage 4']) await lantern.getByText(text).waitFor();
    await page.getByText('1 to 5 May 2026', { exact: true }).waitFor();
  });

  test(`the covers are sharp on a ${name}, whatever their shape`, async (t) => {
    const { page } = await open(t, '/', { viewport, reducedMotion: 'reduce' });
    const covers = page.locator('.cover img, .under-way img');
    await covers.first().waitFor();
    for (const image of await covers.all()) {
      await image.scrollIntoViewIfNeeded();
      const shown = await image.evaluate(async (e) => { await e.decode(); return { file: e.currentSrc, width: e.naturalWidth, height: e.naturalHeight, box: [e.clientWidth, e.clientHeight] }; });
      assert.match(shown.file, /\/large$/);
      assert.ok(shown.width >= shown.box[0] && shown.height >= shown.box[1], JSON.stringify(shown));
    }
    assert.match(await page.locator('.progress-last img').first().evaluate((e) => e.currentSrc), /\/small$/);
  });

  test(`the menu and the intro do not move when the code starts, on a ${name}`, async (t) => {
    const look = (page) => page.evaluate(() => [...document.querySelectorAll('.menu, .intro')].map((e) => [e.outerHTML, JSON.stringify(e.getBoundingClientRect())]));
    for (const mock of ['full', 'empty', 'one']) {
      const plain = await open(t, '/', { viewport, mock, javaScriptEnabled: false });
      const running = await open(t, '/', { viewport, mock });
      assert.deepEqual(await look(running.page), await look(plain.page), mock);
    }
    const [plain, running] = [await open(t, '/map', { viewport, javaScriptEnabled: false }), await open(t, '/map', { viewport })];
    assert.equal(await running.page.locator('.menu').evaluate((e) => e.outerHTML), await plain.page.locator('.menu').evaluate((e) => e.outerHTML));
  });
}

test('the home page fits on the smallest phone', async (t) => {
  const { page } = await open(t, '/', { viewport: SMALL, reducedMotion: 'reduce' });
  await fits(page, 'the home page');
});

test('a line of the intro ends after its comma', async (t) => {
  for (const viewport of [PHONE, WIDE]) {
    const { page } = await open(t, '/', { viewport });
    const clauses = await page.locator('.intro p span').evaluateAll((all) => all.map((e) => [e.textContent, e.offsetHeight / parseFloat(getComputedStyle(e).lineHeight)]));
    assert.deepEqual(clauses.map(([text, lines]) => [text, Math.round(lines)]), [['Slow ways to the sea,', 1], ['and small programs for the evenings.', 1]]);
    await page.context().close();
  }
});

test('without JavaScript there is the name, the intro and the menu', async (t) => {
  const { page } = await open(t, '/', { javaScriptEnabled: false });
  await page.getByRole('heading', { level: 1, name: SITE.name }).waitFor();
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Map' }).waitFor();
  await page.locator('.no-script').waitFor();
});

test('the light data is in the page, and is not asked for again', async (t) => {
  const { page, requests } = await open(t, '/');
  const asked = requests.filter((u) => u.pathname === '/graphql');
  // only the countries and the ways, after the page is drawn
  assert.equal(asked.length, 2);
  for (const url of asked) assert.match(url.searchParams.get('documentId'), /^[0-9a-f]{64}$/);
  assert.equal(await page.locator('.problem').count(), 0);
});

test('words about the owner lead to what is on the site, and are only words when it is not', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce' });
  const about = page.locator('#about');
  assert.match(await about.locator('p').first().textContent(), /^I walk The Lantern Way from one bakery .* by bike, and one day maybe around the moon\.$/);
  assert.deepEqual(await about.locator('a').evaluateAll((all) => all.map((a) => [a.textContent, a.getAttribute('href')])), [
    ['The Lantern Way', '/adventures/lantern-way'], ['bike', '/gear#bikes'], ['my programs', '/#projects'], ['the work of others', 'https://owls.example.org'],
  ]);
  await about.getByRole('link', { name: 'bike' }).click();
  await page.waitForURL('**/gear#bikes');
  await page.waitForFunction(() => document.getElementById('bikes')?.getBoundingClientRect().top < innerHeight);
});

for (const [name, viewport] of [['small phone', SMALL], ['phone', PHONE], ['desktop', WIDE]]) {
  test(`trips still to come say what is known of them and lead nowhere, on a ${name}`, async (t) => {
    const { page, requests } = await open(t, '/', { viewport, reducedMotion: 'reduce' });
    const cards = page.locator('.plans li');
    assert.deepEqual(await cards.evaluateAll((all) => all.map((li) => [...li.children].map((e) => e.textContent))), [
      ['The Long Way to Quince', 'June 2027, about 340 km', 'From the lighthouse back to the old mill, with the sea on the left for <most> of it & no hurry.'],
      ['Three Ponds and a Ferry', 'August 2027, about 1\u202f120 km'],
      ['Over Goose Saddle', 'September 2027', 'On foot, when the heather is out.'],
    ]);
    assert.equal(await cards.locator('a, button, [tabindex], [role]').count(), 0);
    const look = () => cards.first().evaluate((li) => [li, ...li.querySelectorAll('*')].map((e) => { const s = getComputedStyle(e); return [s.cursor, s.color, s.textDecorationLine, s.backgroundColor, s.filter].join(); }));
    const before = await look();
    await cards.first().hover();
    assert.deepEqual(await look(), before, 'nothing changes below the mouse');
    assert.doesNotMatch(before.join(), /pointer|underline/);
    await cards.first().click();
    assert.equal(new URL(page.url()).pathname, '/');
    // in the page from the start, so nothing below them is pushed down
    assert.equal(requests.filter((u) => u.pathname === '/graphql').length, 2);
    await fits(page, 'the home page');
  });
}

test('without an answer about the trips still to come the home page is as it is without them', async (t) => {
  const headingsWith = async (answer) => {
    const { page } = await open(t, '/sources', { viewport: WIDE, reducedMotion: 'reduce' });
    await page.route('**/graphql?*', async (route) => {
      const response = await route.fetch();
      return (await response.text()).includes('"publicPlans"') ? route.fulfill(answer) : route.fulfill({ response });
    });
    const asked = page.waitForResponse('**/graphql?*');
    await page.getByRole('link', { name: 'Home' }).click();
    await asked;
    await page.waitForLoadState('networkidle');
    assert.equal(await page.getByRole('alert').count(), 0);
    return headings(page);
  };
  // the public API does not know the saved query yet, or there are none
  const unknown = await headingsWith({ status: 404, contentType: 'application/json', body: '{"errors":[{"message":"PersistedQueryNotFound"}]}' });
  assert.deepEqual(unknown, await headingsWith({ status: 200, contentType: 'application/json', body: '{"data":{"publicPlans":[]}}' }));
  assert.ok(unknown.includes('Finished') && unknown.includes('About') && !unknown.includes('Planned'));
});

/** The home page with its adventures changed, as the server puts them into it. */
const withAdventures = (change) => (page) =>
  page.route((url) => url.pathname === '/', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/(id="page-data">)(.*?)(<\/script>)/s, (_, before, json, after) => {
      const data = JSON.parse(json);
      data.adventures.forEach(change);
      return before + JSON.stringify(data).replaceAll('<', '\\u003c') + after;
    });
    await route.fulfill({ response, body });
  });
const DAY = 'Up Kettle Hill in a Day';

for (const [name, viewport] of [['phone', PHONE], ['desktop', WIDE]]) {
  test(`an adventure of one day has its climb on its card, on a ${name}`, async (t) => {
    const { page } = await open(t, '/', { viewport, reducedMotion: 'reduce' });
    const [card, longer] = [DAY, 'The Copper Kettle Way'].map((hasText) => page.locator('.cover', { hasText }));
    assert.deepEqual(await card.locator('p').allTextContents(), ['13 June 2026', '187 km, 1\u202f480 m up']);
    assert.equal(await card.locator('.way').count(), 0);
    assert.equal(await longer.locator('.climb').count(), 0);
    assert.match(await longer.locator('p').last().textContent(), /^5 days, /);
    const [picture, next, climb] = await Promise.all([card.locator('figure'), longer.locator('figure'), card.locator('.climb')].map((e) => e.boundingBox()));
    const near = (a, b) => assert.ok(a.every((n, i) => Math.abs(n - b[i]) < 1), `${a} and ${b}`);
    near([picture.width, picture.height, picture.y], [next.width, next.height, next.y]);
    near([climb.x, climb.width, climb.y + climb.height], [picture.x, picture.width, picture.y + picture.height]);
  });
}

test('the card of one day without a cover or without heights has what there is', async (t) => {
  const bare = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce', before: withAdventures((a) => { if (a.name === DAY) a.cover = null; }) });
  const card = bare.page.locator('.cover', { hasText: DAY });
  assert.equal(await card.locator('img').count(), 0);
  assert.ok(await card.locator('.climb').isVisible());
  const flat = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce', before: withAdventures((a) => { if (a.name === DAY) a.heights = null; }) });
  const plain = flat.page.locator('.cover', { hasText: DAY });
  assert.ok(await plain.locator('.way').isVisible());
  assert.deepEqual(await plain.locator('p').allTextContents(), ['13 June 2026', '187 km, 1\u202f480 m up']);
});

test('a trip that goes on and has one day so far still says so', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce', before: withAdventures((a) => { if (a.slug === 'heron-coast-2026') a.dayCount = 1; }) });
  await page.getByText('1 day, 42 km, 210 m up so far').waitFor();
});

test('no name on the map lies over the intro, in windows of any size', async (t) => {
  for (const hasWebGl of [true, false]) for (const [width, height] of [[390, 844], [320, 640], [1366, 660], [1440, 900], [2560, 1300]]) {
    const { page } = await open(t, '/', { viewport: { width, height }, reducedMotion: 'reduce', hasWebGl });
    const names = page.locator(hasWebGl ? '.adventure-label:visible' : '.map-name');
    await names.first().waitFor({ timeout: 20_000 });
    const intro = await page.locator('.intro').boundingBox();
    for (const name of await names.all()) {
      const box = await name.boundingBox();
      const isOver = box.x < intro.x + intro.width && box.x + box.width > intro.x && box.y < intro.y + intro.height && box.y + box.height > intro.y;
      assert.ok(!isOver, `${await name.textContent()} at ${width} x ${height}, ${hasWebGl ? 'the map' : 'the lines'}`);
    }
  }
});

test('a site with nothing on it yet', async (t) => {
  const { page, requests } = await open(t, '/', { mock: 'empty' });
  assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), SITE.name);
  await page.getByRole('contentinfo').waitFor();
  assert.deepEqual(await headings(page), []);
  assert.equal(await page.locator('.menu, .intro p, .site-map, .numbers').count(), 0);
  assert.deepEqual(mapFiles(requests), []);
});

test('a site with one adventure and no word of its owner', async (t) => {
  const { page } = await open(t, '/', { mock: 'one', viewport: WIDE, reducedMotion: 'reduce' });
  assert.deepEqual(await headings(page), ['Finished', 'The Copper Kettle Way']);
  assert.deepEqual(await page.locator('.menu a').allTextContents(), ['Map', 'Adventures']);
  assert.equal(await page.locator('.intro p, #projects, #about').count(), 0);
  await page.locator('.adventure-label', { hasText: 'The Copper Kettle Way' }).waitFor();
  assert.equal(await page.locator('.adventure-label').count(), 1);
  assert.equal(await page.locator('.numbers').count(), 0);
});

test('without an answer the rest stays, and it can be tried again', async (t) => {
  const { page } = await open(t, '/', { mock: 'down' });
  await page.getByRole('alert').getByText("My adventures can't be loaded right now.").waitFor();
  await page.getByRole('heading', { name: 'Projects' }).waitFor();
  await page.context().addCookies([{ name: 'mock', value: 'full', url: page.url() }]);
  await page.getByRole('button', { name: 'Try again' }).click();
  // all that has failed, not only what the page says it of
  for (const name of ['The Lantern Way', 'Around Mirror Lake', 'Eight lakes worth riding around', 'Planned']) await page.getByRole('heading', { name, exact: true }).waitFor();
  await page.locator('.menu').getByRole('link', { name: 'Gear' }).waitFor();
  assert.equal(await page.getByRole('alert').count(), 0);
});

test('the map flies in from the globe on the first visit only', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE });
  const label = page.locator('.adventure-label:visible').first();
  await mapThere(page);
  assert.equal(await label.count(), 0, 'no names on the way');
  await label.waitFor({ timeout: 20_000 });
  const start = Date.now();
  await page.reload();
  await label.waitFor();
  assert.ok(Date.now() - start < 5000, 'no flight of 5 seconds the second time');

  const calm = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce' });
  await calm.page.locator('.adventure-label:visible').first().waitFor();
  assert.equal(await calm.page.evaluate(() => localStorage.length), 0, 'who wants no motion has not seen it yet');
});

test('on a phone held sideways the map still has room for the adventures', async (t) => {
  const warnings = [];
  const { page } = await open(t, '/', { viewport: { width: 844, height: 390 }, reducedMotion: 'reduce', before: async (page) => { page.on('console', (m) => warnings.push(m.text())); } });
  await mapThere(page);
  assert.deepEqual(warnings.filter((text) => text.includes('cannot fit')), []);
});

test('a card and its line on the map light up together', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce' });
  await mapThere(page);
  const label = page.locator('.adventure-label', { hasText: 'The Duck Round' });
  const card = page.locator('.cover', { hasText: 'The Duck Round' });
  await label.hover();
  await page.locator('.cover.is-lit', { hasText: 'The Duck Round' }).waitFor();
  await page.mouse.move(5, 5);
  await page.waitForFunction(() => document.querySelector('.is-lit') === null);
  await card.hover();
  await page.locator('.adventure-label.on', { hasText: 'The Duck Round' }).waitFor({ state: 'attached' });
  await page.locator('.progress', { hasText: 'The Lantern Way' }).getByRole('link').focus();
  await page.mouse.move(5, 5);
  await page.locator('.adventure-label.on', { hasText: 'The Lantern Way' }).waitFor({ state: 'attached' });
});

test('an adventure on the map or in the list opens its page, and the way back returns', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce' });
  await mapThere(page);
  const label = page.getByRole('link', { name: 'The Lantern Way 52%' });
  assert.equal(await label.getAttribute('href'), '/adventures/lantern-way');
  await label.click();
  await page.waitForURL('**/adventures/lantern-way');
  await page.getByRole('heading', { level: 1, name: 'The Lantern Way' }).waitFor();
  assert.equal(await page.title(), `The Lantern Way · ${SITE.name}`);
  await page.goBack();
  await page.getByRole('heading', { level: 1, name: SITE.name }).waitFor();
  assert.equal(await page.title(), SITE.name);
  await page.locator('.cover', { hasText: 'The Copper Kettle Way' }).click();
  await page.waitForURL('**/adventures/copper-kettle-way-2026');
});

for (const [why, options, prepare] of [
  ['without WebGL', { hasWebGl: false }],
  ['while it has not loaded', { until: 'load' }, (page) => slow(page, '**/assets/LiveMap-*.js', 60_000)],
  ['when its file is gone', { expected: /dynamically imported module/ }, (page) => page.route('**/assets/LiveMap-*.js', (route) => route.fulfill({ status: 404, body: 'Not found' }))],
  // not until the network is quiet: the map goes at once, and Chromium never ends a request of its worker that was still running
  ['when its background is down', { until: 'load', expected: /tiles\.openfreemap\.org/ }, (page) => page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ status: 503, body: '' }))],
]) {
  test(`the map is plain lines ${why}`, async (t) => {
    const { page, requests } = await open(t, '/', { viewport: WIDE, ...options, before: prepare });
    const map = page.locator('.lines-map');
    await map.locator('.country').first().waitFor({ state: 'attached' });
    assert.equal(await map.locator('[data-adventure]').count(), 7);
    assert.equal(await map.locator('.ways').count(), 1);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.lines-map')).opacity === '1');
    assert.equal(await page.locator('.live-map').count(), 0);
    if (options.hasWebGl === false) assert.deepEqual(mapFiles(requests), [], 'nothing is loaded that can not be shown');
    const pin = map.getByRole('link', { name: 'The Lantern Way' });
    await pin.hover();
    assert.equal(await map.locator('[data-adventure="duck-round"]').evaluate((e) => e.style.opacity), '0.25');
    await pin.click();
    await page.waitForURL('**/adventures/lantern-way');
  });
}

test('only the name of what is not begun yet is dashed on the map, on either', async (t) => {
  for (const hasWebGl of [true, false]) {
    const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce', hasWebGl });
    const names = page.locator(hasWebGl ? '.adventure-label' : '.map-name');
    await names.first().waitFor({ state: 'attached' });
    assert.deepEqual(await names.evaluateAll((all) => all.filter((e) => getComputedStyle(e).borderTopStyle === 'dashed').map((e) => e.getAttribute('href'))), ['/adventures/goose-round']);
  }
});

test('a part of the page that the menu leads to is led to again after scrolling away', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce' });
  const isThere = () => page.waitForFunction(() => Math.abs(document.getElementById('adventures').getBoundingClientRect().top - 40) < 2);
  const item = page.getByRole('link', { name: 'Adventures', exact: true });
  await item.click();
  await isThere();
  const steps = await page.evaluate(() => history.length);
  await page.mouse.wheel(0, -5000);
  await page.waitForFunction(() => scrollY === 0);
  await item.click();
  await isThere();
  assert.equal(await page.evaluate(() => history.length), steps, 'the way back does not go through it twice');
});

test('by keyboard: past the menu, along it, and with the name of a new page', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE });
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to the content');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.match(await page.evaluate(() => document.activeElement.textContent), /countries/);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/map?view=places');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Map');
});

test('the heights fill up once they are seen, and at once with reduced motion', async (t) => {
  const clip = (page) => page.locator('.strip-done').first().evaluate((e) => getComputedStyle(e).clipPath);
  const moving = await open(t, '/');
  assert.equal(await clip(moving.page), 'inset(0px 100% 0px 0px)');
  await moving.page.locator('.strip').first().scrollIntoViewIfNeeded();
  await moving.page.locator('.strip.is-seen').first().waitFor();
  const calm = await open(t, '/', { reducedMotion: 'reduce' });
  assert.equal(await clip(calm.page), 'none');
});

test('the first download stays small', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
  assert.ok(files.length >= 2);
  const size = (end) => files.filter((f) => f.endsWith(end)).reduce((sum, f) => sum + gzipSync(readFileSync(`dist${f}`)).length, 0) / 1024;
  assert.ok(size('.js') < 90, `the first JavaScript is ${size('.js').toFixed(1)} KB`);
  assert.ok(!files.some((f) => readFileSync(`dist${f}`, 'utf8').includes('cooperativeGestures')), 'MapLibre comes only with a map');
  assert.ok(size('.css') < 10, `the first styles are ${size('.css').toFixed(1)} KB`);
});
