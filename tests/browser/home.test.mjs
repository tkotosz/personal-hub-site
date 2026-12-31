// The home page: what is there before any code runs, every part with something in it, and the states with less.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { fits, open, PHONE, setUp, WIDE } from './app.mjs';

setUp();
const headings = (page) => page.locator('h2, h3').allTextContents();

for (const [name, viewport] of [['phone', PHONE], ['desktop', WIDE]]) {
  test(`every part on a ${name}`, async (t) => {
    const { page } = await open(t, '/', { viewport });
    await fits(page, 'the home page');
    assert.deepEqual(await headings(page), [
      'Under way', 'Winter on the Heron Coast', 'The Lantern Way', 'The Goose Round', 'Finished', 'The Copper Kettle Way', 'The Duck Round', 'Projects', 'Personal Hub', 'This site', 'About',
    ]);
    const map = page.getByRole('region', { name: 'Map of everywhere I have been' });
    assert.equal(await map.locator('[data-adventure]').count(), 5);
    assert.equal(await map.locator('.country').count(), 3);
    assert.equal(await map.locator('.ways').count(), 1);
    const lantern = page.locator('.trail').first();
    for (const text of ['51%', '65 of 128 km', '3 of 6 stages, 6 of 10 stamping points passed', 'Last time, 18 April 2026', 'Next, stage 4']) await lantern.getByText(text).waitFor();
    await page.getByText('1 to 5 May 2026', { exact: true }).waitFor();
  });

  test(`the menu and the intro do not move when the code starts, on a ${name}`, async (t) => {
    const look = (page) => page.evaluate(() => ['.menu', '.intro'].map((s) => [document.querySelector(s).outerHTML, JSON.stringify(document.querySelector(s).getBoundingClientRect())]));
    for (const mock of ['full', 'empty', 'one']) {
      const plain = await open(t, '/', { viewport, mock, javaScriptEnabled: false });
      const running = await open(t, '/', { viewport, mock });
      assert.deepEqual(await look(running.page), await look(plain.page), mock);
    }
    const [plain, running] = [await open(t, '/map', { viewport, javaScriptEnabled: false }), await open(t, '/map', { viewport })];
    assert.equal(await running.page.locator('.menu').evaluate((e) => e.outerHTML), await plain.page.locator('.menu').evaluate((e) => e.outerHTML));
  });
}

test('without JavaScript there is the name, the intro and the menu', async (t) => {
  const { page } = await open(t, '/', { javaScriptEnabled: false });
  await page.getByRole('heading', { level: 1, name: 'Tibor Kotosz' }).waitFor();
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

test('a site with nothing on it yet', async (t) => {
  const { page } = await open(t, '/', { mock: 'empty' });
  assert.deepEqual(await headings(page), ['Projects', 'Personal Hub', 'This site', 'About']);
  assert.deepEqual(await page.locator('.menu a').allTextContents(), ['Projects', 'About']);
  assert.equal(await page.locator('.lines-map, .numbers').count(), 0);
});

test('a site with one adventure', async (t) => {
  const { page } = await open(t, '/', { mock: 'one', viewport: WIDE });
  assert.deepEqual((await headings(page)).slice(0, 2), ['Finished', 'The Copper Kettle Way']);
  assert.equal(await page.locator('.map-name').count(), 1);
  assert.equal(await page.locator('.numbers, .country').count(), 0);
});

test('without an answer the rest stays, and it can be tried again', async (t) => {
  const { page } = await open(t, '/', { mock: 'down' });
  await page.getByRole('alert').getByText("My adventures can't be loaded right now.").waitFor();
  await page.getByRole('heading', { name: 'Projects' }).waitFor();
  await page.context().addCookies([{ name: 'mock', value: 'full', url: page.url() }]);
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('heading', { name: 'The Lantern Way' }).waitFor();
  assert.equal(await page.getByRole('alert').count(), 0);
});

test('an adventure on the map or in the list opens its page, and the way back returns', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE });
  const pin = page.locator('.map-name', { hasText: 'The Lantern Way' });
  await pin.hover();
  assert.equal(await page.locator('[data-adventure="duck-round"]').evaluate((e) => e.style.opacity), '0.25');
  await pin.click();
  await page.waitForURL('**/adventures/lantern-way');
  await page.getByRole('heading', { level: 1, name: 'The Lantern Way' }).waitFor();
  assert.equal(await page.title(), 'The Lantern Way · Tibor Kotosz');
  await page.goBack();
  await page.getByRole('heading', { level: 1, name: 'Tibor Kotosz' }).waitFor();
  assert.equal(await page.title(), 'Tibor Kotosz');
  await page.locator('.cover').first().click();
  await page.waitForURL('**/adventures/copper-kettle-way-2026');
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
  assert.ok(size('.css') < 10, `the first styles are ${size('.css').toFixed(1)} KB`);
});
