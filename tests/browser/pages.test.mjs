// The other pages: the map with its list, a trip, a trail, sources, and addresses that lead nowhere or elsewhere.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITE } from '../../content/site.ts';
import { APP, fits, mapThere, open, PHONE, setUp, slow, SMALL, WIDE, withWiderFont } from './app.mjs';

setUp();
const h1 = (page) => page.getByRole('heading', { level: 1 });

for (const [name, viewport] of [['small phone', SMALL], ['phone', PHONE], ['desktop', WIDE]]) {
  test(`every page fits on a ${name} and opens by its address`, async (t) => {
    for (const [path, title] of [
      ['/map', 'Map'], ['/sources', 'Sources'], ['/adventures/copper-kettle-way-2026', 'The Copper Kettle Way'], ['/adventures/heron-coast-2026', 'Winter on the Heron Coast'],
      ['/adventures/kettle-hill-in-a-day-2026', 'Up Kettle Hill in a Day'],
      ['/adventures/lantern-way', 'The Lantern Way'], ['/adventures/goose-round', 'The Goose Round'], ['/adventures/duck-round', 'The Duck Round'],
    ]) {
      const { page, status } = await open(t, path, { viewport });
      assert.equal(status, 200, path);
      assert.equal(await h1(page).textContent(), title);
      assert.equal(await page.title(), `${title} · ${SITE.name}`);
      await fits(page, path);
      await page.context().close();
    }
  });
}

test('the map has a list for each kind of thing on it, and both tell of each other', async (t) => {
  const { page, requests } = await open(t, '/map', { viewport: WIDE, reducedMotion: 'reduce' });
  await mapThere(page);
  const asked = () => requests.filter((u) => u.pathname === '/graphql').length;
  const label = page.locator('.adventure-label', { hasText: 'The Duck Round' });
  await page.locator('.map-adventures li', { hasText: 'The Duck Round' }).hover();
  await page.locator('.adventure-label.on', { hasText: 'The Duck Round' }).waitFor({ state: 'attached' });
  await label.hover();
  await page.locator('.map-adventures .is-lit', { hasText: 'The Duck Round' }).waitFor();
  // the adventures are close together here, so the map is close enough for regions and towns
  assert.equal(asked(), 3);

  await page.getByRole('link', { name: 'Places' }).click();
  await page.getByText('Towns 4').click();
  const reedwick = page.getByRole('button', { name: 'Reedwick' });
  await reedwick.click();
  assert.equal(await reedwick.getAttribute('aria-pressed'), 'true');
  // around the middle of what is free of the list and the menu is the town, and a tap on it leads to it in the list; a name lies in the very middle
  const town = [460 + (WIDE.width - 460 - 60) / 2, 120 + (WIDE.height - 120 - 60) / 2 + 120];
  await reedwick.click();
  assert.equal(await reedwick.getAttribute('aria-pressed'), 'false');
  await reedwick.click();
  await page.getByText('Towns 4').click();
  const name = page.locator('.hub-map-name', { hasText: 'Reedwick' });
  // moved until the map has drawn it there
  for (let tries = 0; tries < 100 && (await name.count()) === 0; tries++) {
    await page.mouse.move(town[0] + (tries % 2), town[1]);
    await page.waitForTimeout(100);
  }
  assert.equal(await name.count(), 1);
  await page.mouse.click(...town);
  await reedwick.waitFor();
  assert.equal(await reedwick.getAttribute('aria-pressed'), 'true');

  await page.getByRole('link', { name: 'Summits' }).click();
  await page.waitForURL('**/map?view=summits');
  await page.getByRole('button', { name: 'Kettle Hill 1\u202f345 m' }).click();
  await page.getByRole('button', { name: 'Goose Saddle pass' }).waitFor();
});

test('a country without a region keeps its color closer in, and can be tapped there', async (t) => {
  const { page } = await open(t, '/map?view=places', { viewport: WIDE, reducedMotion: 'reduce' });
  await mapThere(page);
  const coast = page.getByRole('button', { name: 'The Far Coast' });
  await page.getByText('Regions 3').waitFor();
  await coast.click();
  const name = page.locator('.hub-map-name', { hasText: 'The Far Coast' });
  // moved until the map has drawn what is there now
  const namedAt = async (x, y, times) => {
    for (let tries = 0; tries < 100; tries++) {
      await page.mouse.move(x + (tries % 2), y);
      await page.waitForTimeout(100);
      if ((await name.count()) === times) return;
    }
    assert.fail(`the name is there ${await name.count()} times, not ${times}`);
  };
  // right below the middle of what is free of the list and the menu: a line runs through the middle
  await namedAt(460 + (WIDE.width - 460 - 60) / 2, 120 + (WIDE.height - 120 - 60) / 2 + 60, 1);

  // back to the adventures, and from there a little farther away: the country is where they end in the east
  await coast.click();
  assert.equal(await coast.getAttribute('aria-pressed'), 'false');
  const east = [1200, 330];
  // not there yet: with a name left from before, the click would come before the map has moved
  await namedAt(...east, 0);
  await page.mouse.wheel(0, 900);
  await namedAt(...east, 1);
  await page.mouse.click(...east);
  await page.locator('[aria-pressed="true"]', { hasText: 'The Far Coast' }).waitFor({ timeout: 5000 });
});

test('a name on the map stays below the list while the map is dragged', async (t) => {
  const { page } = await open(t, '/map', { viewport: WIDE, reducedMotion: 'reduce' });
  await mapThere(page);
  const label = page.locator('.adventure-label:visible').first();
  const [list, from] = [await page.locator('.map-list').boundingBox(), await label.boundingBox()];
  // over the list, and not let go: names are only put elsewhere once the map is still
  const [x, y] = [1100, 780];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - (from.x - list.x - 60), y, { steps: 10 });
  const top = await page.waitForFunction((right) => {
    for (const e of document.querySelectorAll('.adventure-label:not([hidden])')) {
      const box = e.getBoundingClientRect();
      if (box.left > 0 && box.right < right) return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2).closest('.map-list, .adventure-label').className;
    }
    return null;
  }, list.x + list.width, { timeout: 5000 });
  assert.equal(await top.jsonValue(), 'map-list');
  await page.mouse.up();
});

test('from far away the map does not ask for what is only seen closer in', async (t) => {
  // one of them was on the other side of the ocean
  const farther = (html) => html.replace(/"done":\["[^"]+"/, '"done":["_p~iF~ps|U_ulLnnqC_mqNvxq`@"');
  const before = (page) => page.route('**/map', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: farther(await response.text()) });
  });
  const { page, requests } = await open(t, '/map', { viewport: WIDE, reducedMotion: 'reduce', before });
  await mapThere(page);
  assert.equal(requests.filter((u) => u.pathname === '/graphql').length, 2);
});

test('without WebGL the map page has the plain map', async (t) => {
  const { page } = await open(t, '/map', { viewport: WIDE, hasWebGl: false });
  const names = page.locator('.map-name');
  assert.equal(await names.count(), 6);
  await page.getByRole('link', { name: 'Places' }).click();
  await page.locator('.region').first().waitFor({ state: 'attached' });
  assert.equal(await page.locator('.town').count(), 4);
  await page.getByText('Towns 4').click();
  await page.getByRole('button', { name: 'Reedwick' }).click();
  assert.equal(await page.locator('.map-place').textContent(), 'Reedwick');
  assert.equal(await names.count(), 0);
  await page.getByRole('button', { name: 'Reedwick' }).click();
  assert.equal(await names.count(), 6);
  await page.getByRole('link', { name: 'Summits' }).click();
  await page.getByRole('button', { name: 'Kettle Hill 1\u202f345 m' }).click();
  assert.equal(await page.locator('.map-place').textContent(), 'Kettle Hill');
});

test('the menu is beside the list of the map, also on a tablet held upright and a phone held sideways', async (t) => {
  for (const viewport of [{ width: 820, height: 1180 }, { width: 844, height: 390 }, { width: 900, height: 800 }]) {
    const { page } = await open(t, '/map', { viewport });
    for (const font of ['its font', 'a wider font']) {
      const [menu, list] = [await page.locator('.menu').boundingBox(), await page.locator('.map-list').boundingBox()];
      assert.ok(menu.x >= list.x + list.width, `it is over the list at ${viewport.width} with ${font}`);
      await fits(page, `the map at ${viewport.width} with ${font}`);
      await withWiderFont(page);
    }
    await page.context().close();
  }
});

test('on a phone the list can be pulled over the map', async (t) => {
  const { page } = await open(t, '/map');
  const height = async () => (await page.locator('.map-list').boundingBox()).height;
  const before = await height();
  await page.getByRole('button', { name: 'Show more of the list' }).click();
  assert.ok((await height()) > before * 1.5);
  await page.getByRole('button', { name: 'Show the map' }).click();
  assert.equal(await height(), before);
});

test('a trip has its days, its map, its towns and summits and the photos', async (t) => {
  const { page, requests } = await open(t, '/adventures/copper-kettle-way-2026', { viewport: WIDE, reducedMotion: 'reduce' });
  assert.equal(await page.getByRole('heading', { level: 2 }).count(), 5);
  await page.getByText('that was <higher> than it looked & steeper.').waitFor();
  const list = (what, n) => page.getByRole('list', { name: what }).nth(n).getByRole('listitem').allTextContents();
  assert.deepEqual(await list('Summits', 0), ['Kettle Hill 1 345 m', 'Goose Saddle']);
  await page.getByText('Fri 1 May · ⛅ 10 to 17° · 💨 14 km/h W').waitFor();
  assert.deepEqual(await list('Towns', 1), ['Marmalade'], 'one that is not new, too');
  await page.getByRole('region', { name: 'Map of the trip' }).getByRole('button', { name: 'Day 2' }).waitFor();
  assert.ok(requests.some((u) => /^\/pictures\/[0-9a-f]{32}\/small$/.test(u.pathname)));
  // the server said that it is a trip, so only the trip is asked for
  assert.equal(requests.filter((u) => u.pathname === '/graphql').length, 1);

  await page.getByRole('button', { name: 'The kettle at the crossroads' }).click();
  const viewer = page.getByRole('dialog');
  await viewer.getByText('The kettle at the crossroads').waitFor();
  await page.keyboard.press('ArrowRight');
  await viewer.getByText('2 of 3').waitFor();
  await page.goBack();
  await viewer.waitFor({ state: 'detached' });
  assert.equal(new URL(page.url()).pathname, '/adventures/copper-kettle-way-2026');
  assert.match(await page.locator('.foot-links').textContent(), /All sources/);
  await page.getByText('Weather data by Open-Meteo.com').waitFor();
});

test('on a phone a long trip asks only for the pictures near the screen, the others as they come', async (t) => {
  const MANY = 60;
  // a day with many photos, each at an address of its own
  const before = (page) => page.route('**/graphql*', async (route) => {
    const response = await route.fetch();
    const answer = await response.json();
    const [day] = answer.data?.publicTrip?.days ?? [];
    if (day !== undefined) {
      const [photo] = day.photos;
      const numbered = (address, i) => address.replace(/[0-9a-f]{2}(?=\/\w+$)/, i.toString(16).padStart(2, '0'));
      day.photos = Array.from({ length: MANY }, (_, i) => ({ ...photo, id: `many-${i}`, picture: { ...photo.picture, small: numbered(photo.picture.small, i) } }));
    }
    await route.fulfill({ response, json: answer });
  });
  const { page, requests } = await open(t, '/adventures/copper-kettle-way-2026', { before, reducedMotion: 'reduce' });
  const asked = () => new Set(requests.filter((u) => u.pathname.endsWith('/small')).map((u) => u.pathname)).size;
  assert.ok(await page.locator('.trip-shot').count() >= MANY, 'the many photos are on the page');
  assert.ok(asked() < MANY / 2, `${asked()} at once`);
  await page.locator('.trip-shot').nth(MANY - 1).scrollIntoViewIfNeeded();
  await page.waitForFunction((n) => { const image = document.querySelectorAll('.trip-shot img')[n]; return image.complete && image.naturalWidth > 0; }, MANY - 1);
});

test('the main photo of a day comes first', async (t) => {
  for (const viewport of [PHONE, WIDE]) {
    const { page } = await open(t, '/adventures/copper-kettle-way-2026', { viewport, reducedMotion: 'reduce' });
    await page.locator('.trip-shot').first().click();
    // the viewer goes by the time they were taken
    await page.getByRole('dialog').getByText('3 of 3').waitFor();
  }
});

test('a video plays in its place after a tap, and nothing of it is loaded before', async (t) => {
  for (const viewport of [PHONE, WIDE]) {
    const { page, requests } = await open(t, '/adventures/copper-kettle-way-2026', { viewport, reducedMotion: 'reduce' });
    const clips = () => requests.filter((u) => /\/clip$/.test(u.pathname)).length;
    const viewer = page.getByRole('dialog');
    const play = viewer.getByRole('button', { name: 'Play the video' });
    await page.getByRole('region', { name: 'Day 1' }).getByRole('button', { name: 'Video' }).click();
    await play.waitFor();
    await page.waitForLoadState('networkidle');
    assert.equal(clips(), 0);
    await play.click();
    await page.waitForFunction(() => document.querySelector('dialog video')?.currentTime > 0.2);
    assert.equal(await viewer.locator('video').evaluate((v) => v.muted), true);
    assert.deepEqual(await viewer.locator('video').boundingBox(), await viewer.locator('.trip-film').boundingBox(), 'all of it is to be seen, with its buttons');
    assert.ok(clips() > 0);
    await page.keyboard.press('ArrowLeft');
    await viewer.getByText('2 of 3').waitFor();
    await viewer.locator('video').waitFor({ state: 'detached' });
    await page.goBack();
    await viewer.waitFor({ state: 'detached' });
    await page.getByRole('region', { name: 'Day 2' }).getByRole('button', { name: 'Video' }).click();
    await viewer.getByText('The video is not ready to play yet.').waitFor();
    assert.equal(await play.count(), 0);
  }
});

test('a trail says who made it and where its files are, and has the color it has on the map', async (t) => {
  const { page } = await open(t, '/adventures/lantern-way', { viewport: WIDE, reducedMotion: 'reduce' });
  await page.getByText('of 10 stamping points passed').waitFor();
  const maker = page.getByRole('link', { name: 'Friends of the Lantern Way' });
  assert.equal(await maker.getAttribute('href'), 'https://lanterns.example.com/');
  const colorOf = (page) => page.locator('.trail').evaluate((e) => e.style.getPropertyValue('--trail'));
  const color = await colorOf(page);
  await page.getByRole('link', { name: 'Home' }).click();
  const card = page.locator('.progress', { hasText: 'The Lantern Way' });
  assert.equal(await card.evaluate((e) => e.style.getPropertyValue('--c')), color);
  await card.click();
  await page.locator('.trail').waitFor();
  assert.equal(await colorOf(page), color);
});

test('nothing on an adventure is for its owner alone', async (t) => {
  for (const path of ['/adventures/copper-kettle-way-2026', '/adventures/kettle-hill-in-a-day-2026', '/adventures/lantern-way']) {
    for (const viewport of [PHONE, WIDE]) {
      const { page } = await open(t, path, { viewport, reducedMotion: 'reduce' });
      assert.doesNotMatch(await page.locator('#root').innerText(), /\bstamps\b|asked|declined|cover of|caption|edit/i);
      assert.equal(await page.locator('form, input, [href*="/activities"]').count(), 0);
    }
  }
});

test('the skip link leads to the name of what the page is about', async (t) => {
  for (const path of ['/adventures/lantern-way', '/map', '/sources']) {
    const { page } = await open(t, path, { viewport: PHONE, reducedMotion: 'reduce' });
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1', path);
    assert.ok(await h1(page).isVisible());
  }
});

test('the name and the text of an adventure stay from the first moment on', async (t) => {
  for (const [path, name, text] of [['/adventures/lantern-way', 'The Lantern Way', 'From the old mill to the sea, a few days every year.'], ['/adventures/goose-round', 'The Goose Round', undefined]]) {
    const { page } = await open(t, path, {
      before: async (page) => {
        await slow(page, '**/graphql?*', 600);
        await slow(page, '**/assets/TrailPage-*.js', 600);
        // everything the page ever showed, from when the browser had read it to the end
        await page.addInitScript(() => {
          window.shown = [];
          window.openings = new Set();
          const look = () => {
            if (document.readyState === 'loading') return;
            const now = [document.querySelector('h1')?.textContent, document.querySelector('#content > p, .trail-text')?.textContent, document.title];
            if (JSON.stringify(window.shown.at(-1)) !== JSON.stringify(now)) window.shown.push(now);
            if (document.querySelector('.opening') !== null) window.openings.add(document.getElementById('root').innerHTML);
          };
          document.addEventListener('readystatechange', look);
          new MutationObserver(look).observe(document, { childList: true, subtree: true, characterData: true });
        });
      },
    });
    await page.locator('.trail').waitFor();
    assert.deepEqual(await page.evaluate(() => window.shown.map((s) => s.map((x) => x ?? undefined))), [[name, text, `${name} · ${SITE.name}`]]);
    assert.equal(await page.evaluate(() => window.openings.size), 1, 'the app draws the same as the server');
  }
});

test('the menu stays where it is when an adventure has loaded, beside its map', async (t) => {
  const menu = (page) => page.evaluate(() => [...document.querySelectorAll('.menu, .menu a')].map((e) => e.getBoundingClientRect()).map(({ left, top, right, bottom }) => [left, top, right, bottom].map(Math.round).join(' ')));
  for (const viewport of [SMALL, PHONE, { width: 900, height: 800 }, { width: 1100, height: 800 }, { width: 1250, height: 800 }, WIDE]) {
    for (const [path, view, mock] of [['/adventures/lantern-way', '.trail', 'full'], ['/adventures/copper-kettle-way-2026', '.trip', 'full'], ['/adventures/copper-kettle-way-2026', '.trip', 'one'], ['/adventures/kettle-hill-in-a-day-2026', '.trail', 'full']]) {
      const plain = await open(t, path, { viewport, mock, javaScriptEnabled: false });
      const { page } = await open(t, path, { viewport, mock });
      await page.locator(`${view} .menu`).waitFor();
      for (const font of ['its font', 'a wider font']) {
        const where = `${path} at ${viewport.width}, ${mock}, with ${font}`;
        assert.deepEqual(await menu(page), await menu(plain.page), where);
        await fits(page, where);
        if (viewport.width >= 900) assert.ok(await page.evaluate(() => document.querySelector('.menu').getBoundingClientRect().right <= document.querySelector('main').getBoundingClientRect().right), `it is over the map of ${where}`);
        for (const p of [page, plain.page]) await withWiderFont(p);
      }
      await page.context().close();
      await plain.page.context().close();
    }
  }
});

test('an unknown address says so and leads back', async (t) => {
  for (const [path, mock] of [['/nothing', 'full'], ['/adventures/never-was', 'full'], ['/adventures/lantern-way', 'one'], ['/map', 'empty']]) {
    const { page, status } = await open(t, path, { mock });
    assert.equal(status, 404, path);
    assert.equal(await h1(page).textContent(), 'Not found');
    assert.equal(await page.title(), `Not found · ${SITE.name}`);
    await page.getByRole('link', { name: 'Go to the first page' }).click();
    assert.equal(await h1(page).textContent(), SITE.name);
    await page.context().close();
  }
});

test('an earlier address leads to the one it has now', async (t) => {
  const { page } = await open(t, '/adventures/lantern-trail');
  assert.equal(page.url(), `${APP}/adventures/lantern-way`);
  assert.equal(await h1(page).textContent(), 'The Lantern Way');
});

test('an adventure without an answer can be tried again', async (t) => {
  // an earlier address: the server could not say so, then the app finds out by itself
  const { page, status } = await open(t, '/adventures/lantern-trail', { mock: 'down' });
  assert.equal(status, 503);
  await page.getByText("This adventure can't be loaded right now.").waitFor();
  await page.context().addCookies([{ name: 'mock', value: 'full', url: APP }]);
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.waitForURL('**/adventures/lantern-way');
  await page.getByRole('heading', { name: 'Old Mill – Three Geese' }).waitFor();
});

test('a file that is gone since the last version takes only its own part with it', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, expected: /dynamically imported module/ });
  await page.route('**/assets/TripPage-*.js', (route) => route.fulfill({ status: 404, body: 'Not found' }));
  await page.locator('.cover').first().click();
  await page.getByText("This adventure can't be loaded right now.").waitFor();
  assert.equal(await page.getByRole('contentinfo').count(), 1);
  await page.getByRole('link', { name: 'Home' }).click();
  await page.getByRole('heading', { name: 'Projects' }).waitFor();
});

test('from another page the menu leads to a part of the home page', async (t) => {
  const { page } = await open(t, '/sources', { viewport: WIDE });
  await page.getByRole('link', { name: 'About' }).click();
  await page.waitForURL('**/#about');
  await page.waitForFunction(() => document.getElementById('about').getBoundingClientRect().top < innerHeight);
});

for (const [name, viewport] of [['phone', PHONE], ['desktop', WIDE]]) {
  test(`from an adventure opened by its link the menu leads to the parts of the home page, on a ${name}`, async (t) => {
    // the home page does not know its adventures then, and they push everything below them down
    for (const part of ['Adventures', 'Projects', 'About']) {
      const { page } = await open(t, '/adventures/copper-kettle-way-2026', { viewport });
      await slow(page, '**/graphql?*', 500);
      await page.getByRole('link', { name: part, exact: true }).click();
      await page.waitForURL(`**/#${part.toLowerCase()}`);
      await page.locator('.progress').first().waitFor({ state: 'attached' });
      await page.waitForFunction((id) => {
        const { top } = document.getElementById(id).getBoundingClientRect();
        // the last part can't come higher than the end of the page lets it
        return Math.abs(top - 40) < 2 || (top > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2);
      }, part.toLowerCase(), { timeout: 5000 });
      await page.context().close();
    }
  });
}

test('whoever scrolls while the home page still loads is left where they are', async (t) => {
  const { page } = await open(t, '/adventures/lantern-way', { viewport: WIDE, reducedMotion: 'reduce' });
  await slow(page, '**/graphql?*', 1000);
  await page.getByRole('link', { name: 'Projects' }).click();
  await page.waitForFunction(() => scrollY > 0);
  await page.mouse.wheel(0, -5000);
  await page.waitForFunction(() => scrollY === 0);
  await page.locator('.progress').first().waitFor({ state: 'attached' });
  await page.waitForLoadState('networkidle');
  assert.equal(await page.evaluate(() => scrollY), 0);
});
