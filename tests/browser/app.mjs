// What the browser tests share: the built site on invented data (mock/main.ts --built), as the image hands it out, and pages in
// Chromium. What the API answers is chosen by the `mock` cookie (mock/api.ts). The test files run one after the other.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const APP = 'http://localhost:5197';
/** The smallest there is, or a larger one that shows everything larger. */
export const SMALL = { width: 320, height: 640 };
export const PHONE = { width: 390, height: 844 };
export const WIDE = { width: 1440, height: 900 };
/** The map's background: the only address besides the site's own a page may ask. The tests never reach it. */
const TILES = 'https://tiles.openfreemap.org';
const EMPTY_STYLE = JSON.stringify({ version: 8, sources: {}, layers: [{ id: 'ground', type: 'background', paint: { 'background-color': '#111' } }] });

let server;
let browser;
/** Starts the site and the browser for a test file. */
export function setUp() {
  before(async () => {
    const root = fileURLToPath(new URL('../..', import.meta.url));
    server = spawn('node', ['mock/main.ts', '--built'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
    for (let tries = 0; ; tries++) {
      if (await fetch(`${APP}/health`).then((r) => r.ok, () => false)) break;
      assert.ok(tries < 100 && server.exitCode === null, 'the site did not start');
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    browser = await chromium.launch();
  });
  after(async () => {
    await browser?.close();
    server?.kill();
  });
}

/**
 * A page in a browser context of its own. The test fails on any error in the console (but the failures a test asks for) and on
 * any request to another address. `expected`: errors the test is about. `requests`: what was asked for so far. `before`: what to do
 * with the page before it goes anywhere. `hasWebGl: false`: a browser that can't draw the map. `until`: how far it has
 * to have loaded. `timezoneId`: where the visitor is.
 */
export async function open(t, path, { viewport = PHONE, mock = 'full', reducedMotion = 'no-preference', javaScriptEnabled = true, expected = /^$/, hasWebGl = true, until = 'networkidle', timezoneId, before = async () => {} } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion, javaScriptEnabled, timezoneId, hasTouch: viewport.width < 820 });
  await context.addCookies([{ name: 'mock', value: mock, url: APP }]);
  const [problems, requests] = [[], []];
  await context.route((url) => url.origin !== APP, (route) => {
    const url = new URL(route.request().url());
    if (url.origin === TILES) return route.fulfill({ status: 200, contentType: 'application/json', body: EMPTY_STYLE });
    problems.push(`a request to ${url}`);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('request', (request) => requests.push(new URL(request.url())));
  page.on('console', (message) => {
    if (message.type() === 'error' && !/status of (404|503)/.test(message.text()) && !expected.test(message.text())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  t.after(async () => {
    await context.close();
    assert.deepEqual(problems, []);
  });
  if (!hasWebGl) {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return kind.startsWith('webgl') ? null : real.call(this, kind, ...more); };
    });
  }
  await before(page);
  const response = await page.goto(APP + path);
  if (javaScriptEnabled) await page.waitForLoadState(until);
  return { page, requests, status: response.status() };
}

/** The map is there, and what stood in its place is gone. */
export const mapThere = (page) => page.locator('.site-map.is-there').waitFor({ timeout: 20_000 });

/** From now on everything at such an address takes its time. */
export const slow = (page, address, ms) =>
  page.route(address, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    // the page may be gone by then
    await route.continue().catch(() => {});
  });

/** As with a font that is wider than the one of the tests' browser: that is a narrow one, and every computer has its own. */
export const withWiderFont = (page) => page.evaluate(() => { for (const e of document.querySelectorAll('.menu')) e.style.letterSpacing = '0.06em'; });

/** Nothing is wider than the window, and the whole menu is in it: what the map's page cuts off does not make it wider. */
export async function fits(page, where) {
  const [wider, menu] = await page.evaluate(() => [
    Math.max(0, document.documentElement.scrollWidth - innerWidth),
    [...document.querySelectorAll('.menu, .menu a')].every((e) => e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= document.querySelector('.menu').getBoundingClientRect().right && e.getBoundingClientRect().right <= innerWidth),
  ]);
  assert.equal(wider, 0, `${where} is wider than the window`);
  assert.ok(menu, `the menu of ${where} does not fit`);
}
