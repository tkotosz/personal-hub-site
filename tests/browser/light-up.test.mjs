// The adventures on the home page's map light up one after the other (src/home/lightUp.ts): when, in which order, and what ends it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapThere, open, PHONE, setUp, slow, WIDE } from './app.mjs';

setUp();
/** As they began, the lakes as one by their first lap and what is only planned last, and their colors. */
const ORDER = ['lakes', 'duck-round', 'lantern-way', 'copper-kettle-way-2026', 'kettle-hill-in-a-day-2026', 'heron-coast-2026', 'goose-round'];
const COLORS = ['#ff7a6b', '#4aa8ff', '#fb923c', '#f06cb0', '#9fc63a', '#a48bff', '#2bbfae'];

/**
 * A page that writes down with each picture which adventures are dim, on the kit's map (`live`) and on the plain one (`plain`), in
 * `window.seen`. `isFirst`: nobody was here before. `isHidden`: the tab is in the background until `show`.
 */
const watched = (t, { isFirst = false, isHidden = false, prepare = async () => {}, path = '/', ...options } = {}) =>
  open(t, path, {
    viewport: WIDE, until: 'load', ...options,
    before: async (page) => {
      await page.addInitScript(([isFirst, isHidden]) => {
        if (!isFirst) localStorage.setItem('flown', 'yes');
        window.isHidden = isHidden;
        Object.defineProperty(document, 'visibilityState', { get: () => (window.isHidden ? 'hidden' : 'visible') });
        window.seen = [];
        const look = () => {
          const live = [...document.querySelectorAll('.adventure-label')].map((e) => [e.getAttribute('href').split('/').at(-1), e.matches('.unlit')]);
          const plain = [...document.querySelectorAll('[data-adventure]')].map((e) => [e.dataset.adventure.replace('/', ''), e.style.opacity === '0.25']);
          const dim = (all) => (all.length === 0 ? null : all.filter(([, isDim]) => isDim).map(([slug]) => slug));
          const now = { live: dim(live), plain: dim(plain) };
          if (JSON.stringify(now) !== JSON.stringify({ ...window.seen.at(-1), at: undefined })) window.seen.push({ ...now, at: performance.now() });
          requestAnimationFrame(look);
        };
        look();
      }, [isFirst, isHidden]);
      await prepare(page);
    },
  });
const show = (page) => page.evaluate(() => { window.isHidden = false; document.dispatchEvent(new Event('visibilitychange')); });
const seen = (page, map) => page.evaluate((map) => window.seen.filter((s) => s[map] !== null).map((s) => ({ dim: s[map], at: s.at })), map);
const labels = (page) => page.locator('.adventure-label');
const areAllLit = (page) => page.waitForFunction((count) => document.querySelectorAll('.adventure-label').length === count && [...document.querySelectorAll('.adventure-label')].every((e) => getComputedStyle(e).opacity === '1'), ORDER.length);
/** In which order they left the dim ones, and when. */
function litIn(states) {
  const times = new Map();
  for (const { dim, at } of states) for (const slug of ORDER) if (!dim.includes(slug) && !times.has(slug)) times.set(slug, at);
  return [...times].sort(([, a], [, b]) => a - b);
}
/** How many points of a picture have one of the lines' colors, without what is dim. */
async function brightPoints(page, png) {
  return page.evaluate(async ([png, colors]) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))]));
    const drawing = new OffscreenCanvas(image.width, image.height).getContext('2d');
    drawing.drawImage(image, 0, 0);
    const { data } = drawing.getImageData(0, 0, image.width, image.height);
    return colors.map((color) => {
      const wanted = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      let points = 0;
      for (let i = 0; i < data.length; i += 4) if (wanted.every((c, k) => Math.abs(data[i + k] - c) < 20)) points += 1;
      return points;
    });
  }, [png.toString('base64'), COLORS]);
}
/** How far two pictures are apart where they differ most, of 255. */
async function furthestApart(page, ...pngs) {
  return page.evaluate(async (pngs) => {
    const [a, b] = await Promise.all(pngs.map(async (png) => {
      const image = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))]));
      const drawing = new OffscreenCanvas(image.width, image.height).getContext('2d');
      drawing.drawImage(image, 0, 0);
      return drawing.getImageData(0, 0, image.width, image.height).data;
    }));
    return a.length === b.length ? a.reduce((most, value, i) => Math.max(most, Math.abs(value - b[i])), 0) : 255;
  }, pngs.map((png) => png.toString('base64')));
}
/** Lines that are lit: more than what is dim has of its color. The short one of the Heron Coast, in the shade of the lower edge on a phone, has little. The last one is thin and dashed, so it is left out. */
const areBright = (points) => points.slice(0, -2).every((n) => n > 40) && points.at(-2) > 15;
const areDim = (points) => points.every((n) => n < 5);
/** Until the map has drawn it. */
async function drawnSo(page, isSo) {
  for (let tries = 0; ; tries++) {
    const points = await brightPoints(page, await page.locator('.hero').screenshot());
    if (isSo(points)) return;
    assert.ok(tries < 50, points.join());
    await page.waitForTimeout(100);
  }
}

for (const [name, viewport] of [['phone', PHONE], ['desktop', WIDE]]) {
  test(`all are dim until somebody looks, then light up as they began and stay lit, on a ${name}`, async (t) => {
    const { page } = await watched(t, { viewport, isHidden: true });
    await mapThere(page);
    await labels(page).first().waitFor({ state: 'attached' });
    // longer than it waits for a slow map
    await page.waitForTimeout(3500);
    assert.deepEqual(await labels(page).evaluateAll((all) => all.map((e) => getComputedStyle(e).opacity)), Array(ORDER.length).fill('0.25'));
    await drawnSo(page, areDim);

    await show(page);
    await areAllLit(page);
    const states = await seen(page, 'live');
    assert.deepEqual([...states[0].dim].sort(), [...ORDER].sort(), 'dim from the start');
    const times = litIn(states);
    assert.deepEqual(times.map(([slug]) => slug), ORDER);
    assert.ok(times.at(-1)[1] - times[0][1] > 900, 'one after the other');
    assert.ok(times.at(-1)[1] - times[0][1] < 3000, 'not for long');
    for (let i = 1; i < states.length; i++) assert.ok(states[i].dim.every((slug) => states[i - 1].dim.includes(slug)), 'none is dim again');

    // as it is without any of this
    const calm = await watched(t, { viewport, reducedMotion: 'reduce' });
    await mapThere(calm.page);
    await calm.page.waitForLoadState('networkidle');
    await page.waitForLoadState('networkidle');
    for (let tries = 0; ; tries++) {
      const apart = await furthestApart(page, await page.locator('.hero').screenshot(), await calm.page.locator('.hero').screenshot());
      // one is how a number was rounded
      if (apart <= 1) break;
      assert.ok(tries < 20, `at rest it looks as ever, not ${apart} apart`);
      await page.waitForTimeout(200);
    }
  });
}

test('the mouse on a name lights it at once and ends it, and a card does the same', async (t) => {
  for (const where of ['.adventure-label[href$="goose-round"]', '.progress:has([href$="goose-round"])']) {
    const { page } = await watched(t, { isHidden: true });
    await mapThere(page);
    await drawnSo(page, areDim);
    // as an event, as the card is below the window and the map has to stay in it
    if (where.startsWith('.adventure')) await page.locator(where).hover();
    else await page.locator(where).dispatchEvent('pointerover');
    await page.locator('.adventure-label.on[href$="goose-round"]').waitFor();
    assert.equal(await page.locator('.adventure-label.unlit').count(), 0);
    await drawnSo(page, (points) => points.slice(0, -1).every((n) => n < 80) && points.at(-1) > 20);
    if (where.startsWith('.adventure')) await page.mouse.move(5, 5);
    else await page.locator(where).dispatchEvent('pointerout');
    await areAllLit(page);
    await drawnSo(page, areBright);
    await show(page);
    await page.waitForTimeout(1200);
    assert.equal(await page.locator('.adventure-label.unlit').count(), 0, 'it does not begin after that');
    await page.context().close();
  }
});

test('a finger on the map ends it, and a name leads to its page all the time', async (t) => {
  const { page } = await watched(t, { viewport: PHONE, isHidden: true });
  await mapThere(page);
  await page.locator('.adventure-label.unlit').first().waitFor();
  await page.touchscreen.tap(20, 250);
  await areAllLit(page);
  await drawnSo(page, areBright);

  const other = await watched(t, { isHidden: true });
  await mapThere(other.page);
  await other.page.locator('.adventure-label.unlit[href$="lantern-way"]').click();
  await other.page.waitForURL('**/adventures/lantern-way');
});

test('nothing of it with reduced motion, on the first visit, on the way back and on the page of the map', async (t) => {
  const never = async (page, why) => {
    await page.locator('.adventure-label:visible').first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(1500);
    for (const map of ['live', 'plain']) for (const { dim } of await seen(page, map)) assert.deepEqual(dim, [], why);
  };
  await never((await watched(t, { reducedMotion: 'reduce' })).page, 'reduced motion');
  await never((await watched(t, { path: '/map' })).page, 'the page of the map');

  const { page } = await watched(t, { isFirst: true });
  await never(page, 'the first visit');
  assert.equal(await page.evaluate(() => localStorage.getItem('flown')), 'yes', 'it flew');

  // left while it was still going on
  const back = await watched(t);
  await back.page.locator('.adventure-label.unlit').first().waitFor();
  await back.page.getByRole('link', { name: 'Map', exact: true }).first().click();
  await back.page.waitForURL('**/map');
  await back.page.evaluate(() => { window.seen = []; });
  await back.page.goBack();
  await back.page.getByRole('heading', { level: 1, name: 'Map' }).waitFor({ state: 'detached' });
  await never(back.page, 'the way back');
});

for (const [why, options] of [
  ['without WebGL', { hasWebGl: false }],
  ['without WebGL on the first visit, as there is no flight', { hasWebGl: false, isFirst: true }],
  ['while the map has not loaded', { prepare: (page) => slow(page, '**/assets/LiveMap-*.js', 60_000) }],
  ['when its file is gone', { expected: /dynamically imported module/, prepare: (page) => page.route('**/assets/LiveMap-*.js', (route) => route.fulfill({ status: 404, body: 'Not found' })) }],
]) {
  test(`the plain lines do the same ${why}`, async (t) => {
    const { page } = await watched(t, options);
    await page.waitForFunction(() => window.seen.at(-1).plain?.length === 0);
    const states = await seen(page, 'plain');
    assert.deepEqual([...states[0].dim].sort(), [...ORDER].sort(), 'dim from the start');
    assert.deepEqual(litIn(states).map(([slug]) => slug), ORDER);
    await page.waitForFunction(() => [...document.querySelectorAll('[data-adventure], .map-name')].every((e) => getComputedStyle(e).opacity === '1'));
  });
}

test('adventures that come late light up, too, and a map that comes late takes over where the plain one is', async (t) => {
  const late = await watched(t, { mock: 'down' });
  await late.page.getByRole('alert').waitFor();
  await late.page.context().addCookies([{ name: 'mock', value: 'full', url: late.page.url() }]);
  await late.page.getByRole('button', { name: 'Try again' }).click();
  await late.page.locator('.adventure-label.unlit').first().waitFor();
  // the lakes are asked for again, too
  await areAllLit(late.page);

  const { page } = await watched(t, { prepare: (page) => slow(page, '**/assets/LiveMap-*.js', 3500) });
  await mapThere(page);
  await areAllLit(page);
  const states = (await page.evaluate(() => window.seen)).map(({ live, plain }) => live ?? plain).filter((dim) => dim !== null);
  for (let i = 1; i < states.length; i++) assert.ok(states[i].every((slug) => states[i - 1].includes(slug)), 'none is dim again');
});

test('a map that comes late takes over without a dark moment, and the plain one does not flash when it was not there yet', async (t) => {
  const { page } = await watched(t, {
    prepare: async (page) => {
      await slow(page, '**/assets/LiveMap-*.js', 2600);
      await page.addInitScript(() => {
        window.frames = [];
        const look = () => {
          const [map, plain, live] = ['.site-map', '.site-map > .lines', '.site-map > .live-map'].map((at) => document.querySelector(at));
          const opacity = (e) => (e ? Number(getComputedStyle(e).opacity) : 0);
          if (map) window.frames.push({ state: map.className, plain: opacity(plain) * opacity(plain?.firstElementChild), live: opacity(live), isLate: plain?.firstElementChild.getAnimations().some((a) => a.animationName === 'late') });
          requestAnimationFrame(look);
        };
        look();
      });
    },
  });
  await mapThere(page);
  const frames = await page.evaluate(() => window.frames);
  const from = frames.findIndex(({ plain }) => plain > 0.99);
  assert.ok(from >= 0, 'the plain one was there');
  const darkest = Math.min(...frames.slice(from).map(({ plain, live }) => 1 - (1 - plain) * (1 - live)));
  assert.ok(darkest > 0.9, `never darker than ${darkest}`);
  const taking = frames.filter(({ state }) => state.includes('is-ready'));
  assert.ok(taking.length > 3 && taking.every(({ isLate }) => isLate), 'what hides it until it is late still does when the other comes');
});
