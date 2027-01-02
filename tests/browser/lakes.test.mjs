// The lakes: their card, their row and their line on the home page, each with the switch of its own, and their two pages.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITE } from '../../content/site.ts';
import { APP, fits, mapThere, open, PHONE, setUp, slow, SMALL, WIDE } from './app.mjs';

setUp();
const SIZES = [['phone', PHONE], ['desktop', WIDE]];
const LAKE = '/adventures/around-mirror-lake';
const LIST = 'Eight lakes worth riding around';
/** `onMap`: the name on the map, its note and where it leads. `solid` and `dashed`: how many lines there are around lakes. */
const SHOWN = {
  full: { parts: ['Around Mirror Lake', LIST], onMap: [LIST, '4 of 8', '/lakes'], solid: 4, dashed: 3 },
  lakes: { parts: [LIST], onMap: [LIST, '4 of 8', '/lakes'], solid: 4, dashed: 3 },
  lake: { parts: ['Around Mirror Lake'], onMap: ['Around Mirror Lake', '9 times', LAKE], solid: 1, dashed: 0 },
  noLakes: { parts: [], onMap: null },
};
const ADVENTURES = 6;
const h1 = (page) => page.getByRole('heading', { level: 1 });
const ofLakes = (page, at) => page.locator(at).filter({ hasText: /Mirror Lake|Eight lakes/ });

for (const [name, viewport] of SIZES) {
  for (const [mock, { parts, onMap, solid, dashed }] of Object.entries(SHOWN)) {
    test(`on a ${name} with ${mock}: ${parts.join(' and ') || 'nothing of lakes'}, and the same on the map`, async (t) => {
      const { page, requests } = await open(t, '/', { viewport, mock, reducedMotion: 'reduce' });
      await mapThere(page);
      await fits(page, 'the home page');
      const headings = await page.locator('h2, h3').allTextContents();
      assert.deepEqual(headings.slice(headings.indexOf('The Duck Round') + 1, headings.indexOf('Planned')), parts);
      assert.equal(await page.locator('.adventure-label').count(), ADVENTURES + (onMap === null ? 0 : 1));
      if (onMap !== null) {
        const label = ofLakes(page, '.adventure-label');
        await label.waitFor();
        assert.deepEqual([await label.locator('span').textContent(), await label.locator('small').textContent(), await label.getAttribute('href')], onMap);
      }
      // in the page from the start, so nothing is pushed down and the map does not move once more
      assert.equal(requests.filter((u) => u.pathname === '/graphql').length, 2);

      const plain = await open(t, '/', { viewport, mock, reducedMotion: 'reduce', hasWebGl: false });
      const lines = await plain.page.locator('[data-adventure]').evaluateAll((all) => all.map((g) => [g.dataset.adventure, ...['.done', '.ahead'].map((of) => g.querySelector(of).getAttribute('d').split('M').length - 1)]));
      assert.equal(lines.length, ADVENTURES + (onMap === null ? 0 : 1));
      // the first one is under the others
      if (onMap !== null) assert.deepEqual(lines[0], [onMap[2], solid, dashed]);
    });
  }
}

test('no adventure loses its name on the map to the lakes', async (t) => {
  // the same map with a name for the lakes that needs no room: lakes outside of the adventures make it show more, and then all have less
  const nameless = (page) => page.route(({ pathname }) => pathname === '/', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll(LIST, 'x').replaceAll('"Around Mirror Lake"', '"x"') });
  });
  for (const hasWebGl of [true, false]) for (const [width, height] of [[320, 640], [390, 844], [820, 1180], [1366, 660], [1440, 900], [2560, 1300]]) {
    for (const mock of ['full', 'lake']) {
      const names = [];
      for (const before of [nameless, undefined]) {
        const { page } = await open(t, '/', { viewport: { width, height }, mock, reducedMotion: 'reduce', hasWebGl, before });
        if (hasWebGl) await mapThere(page);
        const shown = page.locator(hasWebGl ? '.adventure-label:visible' : '.map-name');
        await shown.first().waitFor();
        names.push((await shown.evaluateAll((all) => all.map((e) => e.getAttribute('href')))).filter((href) => href !== '/lakes' && href !== LAKE));
        if (before !== undefined) assert.equal(await page.getByText(mock === 'full' ? LIST : 'Around Mirror Lake').count(), 0);
        await page.context().close();
      }
      assert.ok(names[0].length > 0);
      assert.deepEqual(names[1], names[0], `${mock} at ${width} x ${height}, ${hasWebGl ? 'the map' : 'the lines'}`);
    }
  }
});

test('the card, the row and the lakes on the map light up together, and a name leads there', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce' });
  await mapThere(page);
  const label = ofLakes(page, '.adventure-label');
  for (const at of ['.around', '.loops']) {
    await page.locator(at).hover();
    await page.locator('.adventure-label.on', { hasText: LIST }).waitFor({ state: 'attached' });
    assert.equal(await page.locator('.is-lit').count(), 2, 'the card and the row');
    await page.mouse.move(2, 2);
    await page.waitForFunction(() => document.querySelector('.is-lit') === null);
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await label.hover();
  await page.locator('.around.is-lit').waitFor();
  await label.click();
  await page.waitForURL('**/lakes');
  assert.equal(await h1(page).textContent(), LIST);
  await page.goBack();
  await page.locator('.around').click();
  await page.waitForURL(`**${LAKE}`);
  await page.goBack();
  await page.locator('.loops').getByRole('link').focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/lakes');

  // alone, the lake leads to its page
  const alone = await open(t, '/', { viewport: WIDE, mock: 'lake', reducedMotion: 'reduce' });
  await mapThere(alone.page);
  await ofLakes(alone.page, '.adventure-label').click();
  await alone.page.waitForURL(`**${LAKE}`);
});

test('the fastest lap on the card is in whole minutes, never rounded up, as on its page', async (t) => {
  const { page } = await open(t, '/', {
    reducedMotion: 'reduce',
    before: (page) => page.route(`${APP}/`, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replaceAll('"fastestSeconds":16992', `"fastestSeconds":${4 * 3600 + 43 * 60 + 38}`) });
    }),
  });
  assert.match(await page.locator('.around dl').innerText(), /4h 43m/);
  assert.match(await page.locator('script[type="application/json"]').first().textContent(), /"fastestSeconds":17018/);
});

/** From now on the answer with the lakes takes its time. */
const slowLakes = (page, ms) => page.route('**/graphql?*', async (route) => {
  const response = await route.fetch();
  if ((await response.text()).includes('"publicLakes"')) await new Promise((resolve) => setTimeout(resolve, ms));
  await route.fulfill({ response }).catch(() => {});
});

test('whoever comes from another page sees the map move no more when the lakes arrive, and never waits long for it', async (t) => {
  for (const from of ['/map', '/gear']) for (const [ms, count] of [[500, ADVENTURES + 1], [60_000, ADVENTURES]]) {
    // the plain map, as it says where it is
    const { page } = await open(t, from, { viewport: WIDE, reducedMotion: 'reduce', hasWebGl: false });
    await slowLakes(page, ms);
    await page.evaluate(() => {
      window.places = new Set();
      const look = () => {
        const place = document.querySelector('.hero .lines-map svg > g')?.getAttribute('transform');
        if (place) window.places.add(`${place} ${document.querySelectorAll('.hero [data-adventure]').length}`);
        requestAnimationFrame(look);
      };
      look();
    });
    await page.locator('.menu').getByRole('link', { name: 'Home', exact: true }).click();
    await page.locator('.hero .map-name').first().waitFor({ timeout: 5000 });
    if (ms < 1000) await page.locator('.loops').waitFor();
    await page.waitForTimeout(300);
    const places = await page.evaluate(() => [...window.places]);
    assert.deepEqual(places.map((p) => Number(p.split(' ').at(-1))), [count], `from ${from}, after ${ms} ms: ${places}`);
  }
});

test('the map with all adventures has nothing of the lakes', async (t) => {
  const { page } = await open(t, '/map', { viewport: WIDE, reducedMotion: 'reduce' });
  await page.locator('.adventure-label:visible').first().waitFor({ timeout: 20_000 });
  assert.equal(await page.locator('.adventure-label').count(), ADVENTURES);
  assert.equal(await ofLakes(page, 'a').count(), 0);
});

test('the drawings are at one scale, and look the same with the styles of the map and without', async (t) => {
  for (const viewport of [SMALL, PHONE, { width: 820, height: 1180 }, WIDE]) {
    const drawings = async (hasWebGl) => {
      const { page } = await open(t, '/', { viewport, reducedMotion: 'reduce', hasWebGl });
      if (hasWebGl) await mapThere(page);
      await fits(page, 'the home page');
      return page.locator('.lake-drawing').evaluateAll((all) => all.map((e) => {
        const [box, water, way] = [e.getBoundingClientRect(), getComputedStyle(e.querySelector('.water')), getComputedStyle(e.querySelector('.way'))];
        return { width: box.width, height: box.height, around: e.querySelector('.way').getTotalLength() * (box.width / e.viewBox.baseVal.width), kilometer: box.width / e.viewBox.baseVal.width, water: water.fill, way: [way.fill, way.stroke, way.strokeWidth, way.strokeDasharray, way.strokeLinecap], right: box.right, isIn: box.left >= 0 && box.right <= innerWidth };
      }));
    };
    const [plain, loaded] = [await drawings(false), await drawings(true)];
    assert.deepEqual(loaded, plain);
    const [card, ...row] = plain;
    assert.equal(row.length, 8);
    assert.ok(card.width > 200 && card.height > 60);
    for (const one of plain) assert.ok(one.isIn && one.width > 0, JSON.stringify(one));
    for (const { kilometer } of row) assert.ok(Math.abs(kilometer / row[0].kilometer - 1) < 0.01);
    assert.deepEqual([...new Set(row.map(({ way }) => way[1]))], ['rgb(255, 122, 107)']);
    const dashed = row.filter(({ way }) => way[3] !== 'none');
    assert.equal(dashed.length, 4, 'dashed while they are still to ride');
    // a small one keeps its shape
    for (const { around, way } of dashed) assert.ok(around === 0 || around / way[3].split(', ').reduce((sum, one) => sum + parseFloat(one), 0) > 8, `${way[3]} on ${around} px at ${viewport.width}`);
  }
});

test('the names of the two large lakes stand on one line, at one height', async (t) => {
  for (const width of [320, 360, 390, 820, 1440]) {
    const { page } = await open(t, '/', { viewport: { width, height: 900 }, reducedMotion: 'reduce', hasWebGl: false });
    const names = await page.locator('.loops-large b').evaluateAll((all) => all.map((e) => { const { top, height } = e.getBoundingClientRect(); return [Math.round(top), height < 1.5 * parseFloat(getComputedStyle(e).lineHeight)]; }));
    assert.deepEqual(names, [[names[0][0], true], [names[0][0], true]], `at ${width}`);
  }
});

for (const [name, viewport] of [['small phone', SMALL], ...SIZES]) {
  test(`both pages open by their address and fit on a ${name}`, async (t) => {
    for (const [path, title, text] of [['/lakes', LIST, '4 of 8'], [LAKE, 'Around Mirror Lake', 'times around']]) {
      const { page, status } = await open(t, path, { viewport, reducedMotion: 'reduce' });
      assert.equal(status, 200);
      assert.equal(await h1(page).textContent(), title);
      assert.equal(await page.title(), `${title} · ${SITE.name}`);
      await page.locator('.trail').getByText(text).first().waitFor();
      await page.getByText('OpenStreetMap contributors').first().waitFor();
      await page.getByRole('link', { name: 'All sources' }).waitFor();
      assert.equal(await page.locator('.trail').evaluate((e) => e.style.getPropertyValue('--trail')), '#2bbfae');
      // no new item in the menu
      assert.deepEqual(await page.locator('.menu a').allTextContents(), ['Home', 'Map', 'Adventures', 'Gear', 'Projects', 'About']);
      // nothing is for the owner alone
      assert.doesNotMatch(await page.locator('#root').innerText(), /not a lap|left out|my site|mark as/i);
      assert.equal(await page.locator('form, input').count(), 0);
      await fits(page, path);
    }
  });
}

test('no name on the map of the lakes is under the menu, where that lies over the map', async (t) => {
  for (const viewport of [PHONE, { width: 820, height: 1180 }]) {
    const { page } = await open(t, '/lakes', { viewport, reducedMotion: 'reduce' });
    const names = page.locator('.adventure-label:visible');
    await names.first().waitFor();
    const menu = await page.locator('.menu').evaluate((e) => e.getBoundingClientRect().bottom);
    const tops = await names.evaluateAll((all) => all.map((e) => e.getBoundingClientRect().top));
    assert.ok(tops.every((top) => top >= menu), `${viewport.width}: names at ${tops}, the menu down to ${menu}`);
  }
});

test('the list leads to the lake with a page, which has its laps and their photos', async (t) => {
  const { page } = await open(t, '/lakes', { viewport: WIDE, reducedMotion: 'reduce' });
  const links = page.locator('.trail main a[href^="/adventures/"]');
  assert.deepEqual(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href'))), [LAKE]);
  await links.click();
  await page.waitForURL(`**${LAKE}`);
  const laps = page.getByRole('group', { name: 'The laps' }).getByRole('button');
  await laps.first().waitFor();
  assert.equal(await laps.count(), 9);
  await laps.nth(4).click();
  await page.getByText('I forgot to resume after the pier').waitFor();
  const photo = page.locator('.trail section img').first();
  await photo.scrollIntoViewIfNeeded();
  await photo.click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.goBack();
  await page.waitForURL('**/lakes');

  // without the page, the same lake leads nowhere
  const list = await open(t, '/lakes', { viewport: WIDE, mock: 'lakes', reducedMotion: 'reduce' });
  await list.page.getByText('4 of 8').first().waitFor();
  assert.equal(await list.page.locator('.trail main a[href^="/adventures/"]').count(), 0);
});

test('the name and the text stay from the first moment on, and the menu stays where it is', async (t) => {
  const menu = (page) => page.evaluate(() => [...document.querySelectorAll('.menu, .menu a')].map((e) => e.getBoundingClientRect()).map(({ left, top, right, bottom }) => [left, top, right, bottom].map(Math.round).join(' ')));
  for (const [path, file, title, text] of [['/lakes', 'LakesPage', LIST, 'All of them less than a day from Northtown.'], [LAKE, 'LakePage', 'Around Mirror Lake', 'The first time took five days. Now it fits between two meals.']]) {
    for (const [, viewport] of SIZES) {
      const plain = await open(t, path, { viewport, javaScriptEnabled: false });
      const { page } = await open(t, path, {
        viewport,
        before: async (page) => {
          await slow(page, '**/graphql?*', 400);
          await slow(page, `**/assets/${file}-*.js`, 400);
          await page.addInitScript(() => {
            window.shown = new Set();
            window.openings = new Set();
            const look = () => {
              if (document.readyState === 'loading') return;
              window.shown.add(JSON.stringify([document.querySelector('h1')?.textContent, document.querySelector('#content > p, .trail-text')?.textContent, document.title]));
              if (document.querySelector('.opening') !== null) window.openings.add(document.getElementById('root').innerHTML);
            };
            document.addEventListener('readystatechange', look);
            new MutationObserver(look).observe(document, { childList: true, subtree: true, characterData: true });
          });
        },
      });
      await page.locator('.trail .menu').waitFor();
      assert.deepEqual(await page.evaluate(() => [...window.shown].map((s) => JSON.parse(s))), [[title, text, `${title} · ${SITE.name}`]]);
      assert.equal(await page.evaluate(() => window.openings.size), 1, 'the app draws the same as the server');
      assert.deepEqual(await menu(page), await menu(plain.page));
    }
  }
});

test('an earlier address leads on, and what is not on the site is not found', async (t) => {
  const moved = await open(t, '/adventures/laps-of-mirror-lake');
  assert.equal(moved.page.url(), `${APP}${LAKE}`);
  assert.equal(await h1(moved.page).textContent(), 'Around Mirror Lake');
  for (const [path, mock] of [['/lakes', 'lake'], [LAKE, 'lakes'], ['/lakes', 'noLakes'], [LAKE, 'noLakes'], ['/lakes', 'empty']]) {
    const { page, status } = await open(t, path, { mock });
    assert.equal(status, 404, `${path} with ${mock}`);
    assert.equal(await h1(page).textContent(), 'Not found');
  }
});

test('without an answer the pages can be tried again, and the home page is as it is without lakes', async (t) => {
  for (const [path, problem, title] of [['/lakes', "The list of lakes can't be loaded right now.", LIST], [LAKE, "This adventure can't be loaded right now.", 'Around Mirror Lake']]) {
    const { page, status } = await open(t, path, { mock: 'down' });
    assert.equal(status, 503);
    await page.getByText(problem).waitFor();
    await page.context().addCookies([{ name: 'mock', value: 'full', url: APP }]);
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByRole('heading', { level: 1, name: title }).waitFor();
  }
  // the public API does not know the saved query yet
  const { page } = await open(t, '/sources', { viewport: WIDE, reducedMotion: 'reduce' });
  await page.route('**/graphql?*', async (route) => {
    const response = await route.fetch();
    return (await response.text()).includes('"publicLakes"') ? route.fulfill({ status: 404, contentType: 'application/json', body: '{"errors":[{"message":"PersistedQueryNotFound"}]}' }) : route.fulfill({ response });
  });
  await page.getByRole('link', { name: 'Home' }).click();
  await mapThere(page);
  assert.equal(await page.getByRole('alert').count(), 0);
  assert.equal(await page.locator('.around, .loops').count(), 0);
  assert.equal(await page.locator('.adventure-label').count(), ADVENTURES);
});
