// The other pages: the map with its list, a trip, a trail, sources, and addresses that lead nowhere or elsewhere.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APP, fits, open, PHONE, setUp, slow, WIDE } from './app.mjs';

setUp();
const h1 = (page) => page.getByRole('heading', { level: 1 });

for (const [name, viewport] of [['phone', PHONE], ['desktop', WIDE]]) {
  test(`every page fits on a ${name} and opens by its address`, async (t) => {
    for (const [path, title] of [
      ['/map', 'Map'], ['/sources', 'Sources'], ['/adventures/copper-kettle-way-2026', 'The Copper Kettle Way'], ['/adventures/heron-coast-2026', 'Winter on the Heron Coast'],
      ['/adventures/lantern-way', 'The Lantern Way'], ['/adventures/goose-round', 'The Goose Round'], ['/adventures/duck-round', 'The Duck Round'],
    ]) {
      const { page, status } = await open(t, path, { viewport });
      assert.equal(status, 200, path);
      assert.equal(await h1(page).textContent(), title);
      assert.equal(await page.title(), `${title} · Tibor Kotosz`);
      await fits(page, path);
      await page.context().close();
    }
  });
}

test('the map has a list for each kind of thing on it', async (t) => {
  const { page, requests } = await open(t, '/map', { viewport: WIDE });
  const names = page.locator('.map-name');
  assert.equal(await names.count(), 5);
  const asked = () => requests.filter((u) => u.pathname === '/graphql').length;
  assert.equal(asked(), 2, 'what is closer in is not loaded yet');

  await page.getByRole('link', { name: 'Places' }).click();
  await page.locator('.region').first().waitFor({ state: 'attached' });
  assert.equal(asked(), 3);
  assert.equal(await page.locator('.town').count(), 4);
  await page.getByText('Towns 4').click();
  await page.getByRole('button', { name: 'Reedwick' }).click();
  assert.equal(await page.locator('.map-place').textContent(), 'Reedwick');
  assert.equal(await names.count(), 0);
  await page.getByRole('button', { name: 'Reedwick' }).click();
  assert.equal(await names.count(), 5);

  await page.getByRole('link', { name: 'Summits' }).click();
  await page.waitForURL('**/map?view=summits');
  await page.getByRole('button', { name: 'Kettle Hill 1\u202f345 m' }).click();
  assert.equal(await page.locator('.map-place').textContent(), 'Kettle Hill');
  await page.getByRole('button', { name: 'Goose Saddle pass' }).waitFor();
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

test('a trip has its days, what was new and the photos', async (t) => {
  const { page, requests } = await open(t, '/adventures/copper-kettle-way-2026');
  assert.equal(await page.getByRole('heading', { level: 2 }).count(), 5);
  await page.getByText('that was <higher> than it looked & steeper.').waitFor();
  await page.getByText('First time on Kettle Hill, 1\u202f345 m').waitFor();
  await page.getByAltText('The kettle at the crossroads').scrollIntoViewIfNeeded();
  assert.ok(requests.some((u) => /^\/pictures\/[0-9a-f]{32}\/small$/.test(u.pathname)));
  // the server said that it is a trip, so only the trip is asked for
  assert.equal(requests.filter((u) => u.pathname === '/graphql').length, 1);
});

test('a trail says where it comes from', async (t) => {
  const { page } = await open(t, '/adventures/lantern-way');
  await page.getByText('stamping points passed', { exact: true }).waitFor();
  assert.equal(await page.getByRole('link', { name: 'Friends of the Lantern Way' }).getAttribute('href'), 'https://lanterns.example.com/');
  assert.equal(await page.getByRole('button').count(), 0);
  // nobody has written down yet who made this one
  const other = await open(t, '/adventures/goose-round');
  await other.page.getByText('come from those who made it').waitFor();
});

test('the name and the text of an adventure stay from the first moment on', async (t) => {
  for (const [path, name, text, when] of [
    ['/adventures/lantern-way', 'The Lantern Way', 'From the old mill to the sea, a few days every year.', 'On foot, 6 stages'],
    ['/adventures/goose-round', 'The Goose Round', undefined, 'By bike, 2 stages'],
  ]) {
    const { page } = await open(t, path, {
      before: async (page) => {
        await slow(page, '**/graphql?*', 600);
        await slow(page, '**/assets/TrailView-*.js', 600);
        // everything the page ever showed, from when the browser had read it to the end
        await page.addInitScript(() => {
          window.shown = [];
          window.openings = new Set();
          const look = () => {
            if (document.readyState === 'loading') return;
            const now = [document.querySelector('h1')?.textContent, document.querySelector('#content > p')?.textContent, document.title];
            if (JSON.stringify(window.shown.at(-1)) !== JSON.stringify(now)) window.shown.push(now);
            if (document.querySelector('.text-page') !== null) window.openings.add(document.getElementById('root').innerHTML);
          };
          document.addEventListener('readystatechange', look);
          new MutationObserver(look).observe(document, { childList: true, subtree: true, characterData: true });
        });
      },
    });
    await page.getByRole('heading', { name: 'Stages', exact: true }).waitFor();
    const title = `${name} · Tibor Kotosz`;
    assert.deepEqual(await page.evaluate(() => window.shown.map((s) => s.map((x) => x ?? undefined))), [[name, text, title], [name, when, title]]);
    assert.equal(await page.evaluate(() => window.openings.size), 1, 'the app draws the same as the server');
  }
});

test('an unknown address says so and leads back', async (t) => {
  for (const [path, mock] of [['/nothing', 'full'], ['/adventures/never-was', 'full'], ['/adventures/lantern-way', 'one'], ['/map', 'empty']]) {
    const { page, status } = await open(t, path, { mock });
    assert.equal(status, 404, path);
    assert.equal(await h1(page).textContent(), 'Not found');
    assert.equal(await page.title(), 'Not found · Tibor Kotosz');
    await page.getByRole('link', { name: 'Go to the first page' }).click();
    assert.equal(await h1(page).textContent(), 'Tibor Kotosz');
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
  await page.getByText('Two stages in a day').waitFor();
});

test('a file that is gone since the last version takes only its own part with it', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, expected: /dynamically imported module/ });
  await page.route('**/assets/TripView-*.js', (route) => route.fulfill({ status: 404, body: 'Not found' }));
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
      await page.locator('.trail').first().waitFor({ state: 'attached' });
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
  await page.locator('.trail').first().waitFor({ state: 'attached' });
  await page.waitForLoadState('networkidle');
  assert.equal(await page.evaluate(() => scrollY), 0);
});
