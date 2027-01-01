// The pages about gear: all kits, one with its bags on the photo, one with two versions, and a bike.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SITE } from '../../content/site.ts';
import { APP, fits, open, PHONE, setUp, WIDE } from './app.mjs';

setUp();
const WEEKEND = '/gear/weekend-by-bike';
const bagOn = (page, name) => page.getByRole('group', { name: 'Bags on the photo' }).getByRole('button', { name, exact: true });
const bagIn = (page, name) => page.locator('.inside').getByRole('button', { name });
const inside = (page) => page.locator('.inside h2').textContent();
/** What the dark leaves out, and whether there is any. */
const dark = (page) => page.locator('.shot > svg').evaluate((svg) => ({ isOn: svg.classList.contains('is-lit'), hole: svg.querySelector('.hole')?.getAttribute('d') }));
const isLit = async (page, name) => {
  const { isOn, hole } = await dark(page);
  return isOn && hole === (await bagOn(page, name).getAttribute('d'));
};
/** The page with other data than the mock's: what the server put into it is changed on its way. */
const withKit = (change, path = WEEKEND) => (page) =>
  page.route(`**${path}`, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/(id="page-data">)(.*?)(<\/script>)/s, (_, start, json, end) => {
      const data = JSON.parse(json);
      change(data.kit);
      return start + JSON.stringify(data).replaceAll('<', '\\u003c') + end;
    });
    await route.fulfill({ response, body });
  });

for (const [name, viewport] of [['narrow phone', { width: 360, height: 700 }], ['phone', PHONE], ['desktop', WIDE]]) {
  test(`every page about gear fits on a ${name} and is the same before its code runs`, async (t) => {
    for (const [path, heading, title] of [
      ['/gear', 'Gear', 'Gear'], [WEEKEND, 'Gear: Weekend by bike', 'Weekend by bike'], ['/gear/a-day-on-foot', 'Gear: A day on foot', 'A day on foot'], ['/gear/the-heron', 'Gear: The Heron', 'The Heron'],
    ]) {
      const { page, status, requests } = await open(t, path, { viewport });
      assert.equal(status, 200, path);
      assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), heading);
      assert.equal(await page.title(), `${title} · ${SITE.name}`);
      await fits(page, path);
      // everything was in the page
      assert.equal(requests.filter((u) => u.pathname === '/graphql').length, 0);
      const look = (page) => page.evaluate(() => ['.menu', '.gear-title', '.lead'].map((s) => document.querySelector(s)).map((e) => e && [e.outerHTML, JSON.stringify(e.getBoundingClientRect())]));
      const plain = await open(t, path, { viewport, javaScriptEnabled: false });
      assert.deepEqual(await look(page), await look(plain.page), path);
      await page.context().close();
      await plain.page.context().close();
    }
  });
}

test('the bags by touch', async (t) => {
  const { page } = await open(t, WEEKEND);
  assert.equal(await inside(page), 'What is where');
  assert.equal((await dark(page)).isOn, false);
  await bagOn(page, 'Saddle bag').tap();
  assert.equal(await inside(page), 'Saddle bag');
  assert.ok(await isLit(page, 'Saddle bag'));
  await page.locator('.inside').getByText('12 L, 1.41 kg inside').waitFor();
  assert.deepEqual(await page.locator('.inside .row b').allTextContents(), ['Tent', 'Quilt']);
  // another one, and then the same again
  await bagOn(page, 'Frame bag').tap();
  assert.ok(await isLit(page, 'Frame bag'));
  await bagOn(page, 'Frame bag').tap();
  assert.equal(await inside(page), 'What is where');
  assert.equal((await dark(page)).isOn, false);
});

test('the bags with the mouse: lit while it is on one, on the photo or in the list', async (t) => {
  const { page } = await open(t, WEEKEND, { viewport: WIDE });
  await bagOn(page, 'Handlebar roll').hover();
  assert.ok(await isLit(page, 'Handlebar roll'));
  assert.equal(await inside(page), 'What is where');
  await bagIn(page, 'Frame bag').hover();
  assert.ok(await isLit(page, 'Frame bag'));
  await page.mouse.move(5, 5);
  assert.equal((await dark(page)).isOn, false);
  await bagOn(page, 'Saddle bag').click();
  await bagOn(page, 'Frame bag').hover();
  assert.ok(await isLit(page, 'Frame bag'));
  await page.mouse.move(5, 5);
  assert.ok(await isLit(page, 'Saddle bag'), 'the chosen one again');
  await page.getByRole('button', { name: 'All bags' }).click();
  await page.mouse.move(5, 5);
  assert.equal((await dark(page)).isOn, false);
  // the list is as high as the photo, and scrolls
  const [photo, list] = [await page.locator('.shot').boundingBox(), await page.locator('.inside').boundingBox()];
  assert.ok(Math.abs(photo.height - list.height) < 1);
});

test('the bags by keyboard', async (t) => {
  const { page } = await open(t, WEEKEND, { viewport: WIDE });
  const focused = () => page.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent);
  await bagOn(page, 'Saddle bag').focus();
  await page.keyboard.press('Enter');
  assert.equal(await bagOn(page, 'Saddle bag').getAttribute('aria-pressed'), 'true');
  assert.equal(await inside(page), 'Saddle bag');
  await page.keyboard.press('Tab');
  assert.equal(await focused(), 'Frame bag');
  await page.keyboard.press('Space');
  assert.equal(await inside(page), 'Frame bag');
  await page.keyboard.press('Escape');
  assert.equal(await inside(page), 'What is where');
  // from the list: to the way back, and back to where one was
  await bagIn(page, 'Frame bag').focus();
  await page.keyboard.press('Enter');
  assert.equal(await focused(), 'All bags');
  assert.ok(await isLit(page, 'Frame bag'));
  await page.keyboard.press('Enter');
  assert.match(await focused(), /^Frame bag/);
});

test('a bag on the other side brings that photo', async (t) => {
  const { page } = await open(t, WEEKEND, { viewport: WIDE });
  const shown = () => page.locator('.shot-side.is-shown img').getAttribute('alt');
  assert.equal(await shown(), 'Weekend by bike, all packed. From the right');
  await bagIn(page, 'Fork bag, left').click();
  assert.equal(await shown(), 'Weekend by bike, all packed. From the left');
  assert.ok(await isLit(page, 'Fork bag, left'));
  // turned away from it, it is not chosen any more; one on both sides stays
  await page.getByRole('button', { name: 'See it: From the right', exact: true }).click();
  assert.equal(await inside(page), 'What is where');
  await bagOn(page, 'Saddle bag').click();
  await page.getByRole('button', { name: 'See it: From the left', exact: true }).click();
  assert.ok(await isLit(page, 'Saddle bag'));
  assert.equal(await inside(page), 'Saddle bag');
  // one that is on no photo is only opened
  await page.getByRole('button', { name: 'All bags' }).click();
  await bagIn(page, 'Under the seat').click();
  await page.mouse.move(5, 5);
  assert.equal(await inside(page), 'Under the seat');
  assert.equal((await dark(page)).isOn, false);
  // photos without a title
  const untitled = await open(t, WEEKEND, { before: withKit((kit) => { for (const p of kit.photos) p.title = null; }) });
  await untitled.page.getByRole('button', { name: 'See the other side', exact: true }).tap();
  assert.ok(await bagOn(untitled.page, 'Fork bag, left').isVisible());
});

test('what it weighs, and what is not weighed', async (t) => {
  const { page } = await open(t, WEEKEND, { viewport: WIDE, reducedMotion: 'reduce' });
  const total = page.getByRole('region', { name: 'What it weighs' });
  assert.equal(await total.locator('.total-number').textContent(), '4.72kg so far');
  assert.equal(await total.locator('p').textContent(), 'That is what I carry, as far as I know what it weighs. What I wear, or what is fixed on, comes to another 10.1 kg +. 3 things are not weighed yet and not in it. A + shows where something is missing.');
  assert.deepEqual(await total.locator('.parts span').allTextContents(), ['Sleeping', 'Bags', 'Tools and repair', 'Coffee and food', 'Clothes']);
  const clothes = page.locator('.kind', { hasText: 'Rain jacket' });
  await clothes.getByText('198 g + carried, 310 g + worn, 2 not weighed yet').waitFor();
  await page.locator('.kind').getByText('about 770 g').waitFor();
  await page.getByText('“About” is what the maker says; the other things I weighed myself, and the sums count both.').waitFor();
  assert.equal(await page.locator('.kind').getByRole('link', { name: 'Nordal Owl 1' }).getAttribute('href'), 'https://nordal.example.com/owl-1');
  assert.equal(await page.getByRole('img', { name: 'Tent', exact: true }).count(), 1);
  await total.getByRole('link', { name: /^Clothes/ }).click();
  await page.waitForURL(`**${WEEKEND}#part-4`);
  await page.waitForFunction(() => Math.abs(document.getElementById('part-4').getBoundingClientRect().top - 20) < 2);
});

test('the large number says no more than is known', async (t) => {
  const withLines = (change) => withKit((kit) => {
    const lines = kit.groups.flatMap((g) => g.lines);
    for (const line of lines) change(line);
    const gramsOf = (own) => own.reduce((sum, l) => sum + (l.weight?.grams ?? 0) * l.quantity, 0);
    const sumsOf = (own) => {
      const [worn, carried] = [own.filter((l) => l.isWorn), own.filter((l) => !l.isWorn)];
      return [{ variant: null, carriedGrams: gramsOf(carried), wornGrams: gramsOf(worn), carriedNotWeighed: carried.filter((l) => l.weight === null).length, wornNotWeighed: worn.filter((l) => l.weight === null).length }];
    };
    kit.sums = sumsOf(lines);
    for (const g of kit.groups) g.sums = sumsOf(g.lines);
    for (const b of kit.bags) b.sums = sumsOf(lines.filter((l) => l.bag === b.name));
  });
  const scale = (grams) => ({ grams, from: 'SCALE' });
  // all that is carried is weighed, nothing that is worn, and no group has both: there is no + anywhere
  const carried = await open(t, WEEKEND, { before: withLines((l) => { l.isWorn ||= l.bag === 'Fork bag, right'; l.weight = l.isWorn ? null : scale(100); }) });
  assert.equal(await carried.page.locator('.total p').textContent(), 'That is what I carry.');
  assert.equal(await carried.page.getByText(/ \+/).count(), 0);
  // one group is not weighed at all, which needs no + either
  const group = await open(t, WEEKEND, { before: withLines((l) => { l.weight = l.isWorn || l.name === 'Rain jacket' || l.name === 'Night clothes' ? null : scale(100); }) });
  assert.equal(await group.page.locator('.total p').textContent(), 'That is what I carry, as far as I know what it weighs. 2 things are not weighed yet and not in it.');
  // most of it is not weighed: no large number, and the parts still say what is known
  const few = await open(t, WEEKEND, { before: withLines((l) => { l.weight = l.name === 'Cup' ? scale(75) : null; }) });
  await few.page.locator('.kind').getByText('150 g +, 3 not weighed yet').waitFor();
  assert.equal(await few.page.locator('.total').count(), 0);
});

test('a kit with two versions shows one of them at a time', async (t) => {
  const { page } = await open(t, '/gear/a-day-on-foot', { viewport: WIDE });
  const things = () => page.locator('.kind b').allTextContents();
  const number = () => page.locator('.total-number').textContent();
  assert.deepEqual(await things(), ['Shoes', 'Poles', 'Backpack', 'Water', 'Sun hat', 'Stamp book']);
  assert.equal(await number(), '2.05kg');
  // nothing is in this bag in summer
  assert.equal(await bagOn(page, 'Main compartment').count(), 0);
  await page.getByRole('button', { name: 'Winter' }).click();
  assert.equal(await page.getByRole('button', { name: 'Winter' }).getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await things(), ['Boots', 'Poles', 'Backpack', 'Water', 'Hat and gloves', 'Down jacket', 'Thermos', 'Stamp book']);
  assert.equal(await number(), '2.41kg so far');
  await bagOn(page, 'Main compartment').click();
  assert.deepEqual(await page.locator('.inside .row b').allTextContents(), ['Down jacket', 'Thermos']);
  await page.getByRole('button', { name: 'Summer' }).click();
  assert.equal(await inside(page), 'What is where');
  // none of this on a kit without versions
  assert.equal(await (await open(t, WEEKEND)).page.locator('.variants').count(), 0);
});

test('all kits, and the bike with what it is packed for', async (t) => {
  const { page } = await open(t, '/', { viewport: WIDE, reducedMotion: 'reduce' });
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Gear' }).click();
  await page.waitForURL('**/gear');
  assert.deepEqual(await page.getByRole('heading', { level: 2 }).allTextContents(), ['A day on foot', 'Weekend by bike', 'The Heron']);
  await page.getByText('4.72 kg +, 3 not weighed yet').waitFor();
  await page.getByRole('navigation', { name: 'Kits' }).getByRole('link', { name: 'The Heron' }).click();
  await page.waitForURL('**/gear/the-heron');
  await page.getByRole('heading', { name: 'Seat and bars' }).waitFor();
  assert.deepEqual(await page.locator('.kit-entry dl > div').allTextContents(), ['Weightabout 9.8 kg', 'FrameSteel', 'Gears1x12', 'Tires45 mm']);
  // its parts are not added up
  assert.equal(await page.locator('.total, .kind .sum').count(), 0);
  await page.getByText('about 1.96 kg').waitFor();
  await page.getByRole('link', { name: 'Packed for: Weekend by bike' }).click();
  await page.waitForURL(`**${WEEKEND}`);
  await page.locator('.kind').getByRole('link', { name: 'Heron', exact: true }).click();
  await page.waitForURL('**/gear/the-heron');
  await page.goBack();
  assert.equal(await page.title(), `Weekend by bike · ${SITE.name}`);
});

test('every photo of a bike is shown once, with or without bags on it', async (t) => {
  const HERON = '/gear/the-heron';
  let photos;
  await open(t, WEEKEND, { before: withKit((kit) => { photos = kit.photos; }) });
  const shown = async (change) => {
    const { page } = await open(t, HERON, { viewport: WIDE, before: withKit((kit) => { kit.photos = photos.map((p) => ({ ...p, outlines: [] })); change(kit); }, HERON) });
    await fits(page, 'a bike with photos');
    return { page, alts: await page.locator('.kit-entry img, .packed img').evaluateAll((all) => all.map((img) => img.alt)) };
  };
  // beside the bike's own picture
  const { page, alts } = await shown(() => {});
  assert.deepEqual(alts, ['The Heron', 'The Heron. From the right', 'The Heron. From the left']);
  await page.getByRole('button', { name: 'See it: From the left', exact: true }).click();
  assert.equal(await page.locator('.shot-side.is-shown img').getAttribute('alt'), 'The Heron. From the left');
  // the first stands in for a picture of its own
  assert.deepEqual((await shown((kit) => { kit.describes.picture = null; })).alts, ['The Heron. From the right', 'The Heron. From the left']);
  const one = await shown((kit) => { kit.describes.picture = null; kit.photos.length = 1; });
  assert.deepEqual(one.alts, ['The Heron. From the right']);
  assert.equal(await one.page.locator('.packed').count(), 0);
});

test('the menu has room for its six items on the smallest phone too', async (t) => {
  for (const width of [320, 359, 360, 390]) {
    const { page } = await open(t, '/gear', { viewport: { width, height: 640 } });
    await fits(page, `/gear at ${width}`);
    const [count, room] = await page.locator('.menu').evaluate((menu) => [menu.children.length, menu.getBoundingClientRect().right - menu.lastElementChild.getBoundingClientRect().right]);
    assert.equal(count, 6);
    assert.ok(room >= 4, `at ${width} the last item is ${room} px from the edge of the menu`);
  }
});

test('without JavaScript it is a plain list with everything in it', async (t) => {
  const { page } = await open(t, WEEKEND, { javaScriptEnabled: false });
  const list = page.locator('.plain');
  assert.equal(await list.evaluate((e) => getComputedStyle(e).opacity), '1');
  await list.getByText('Nordal Owl 1, fly and inner, Saddle bag').waitFor();
  assert.equal(await list.locator('li').count(), 21);
  await page.goto(`${APP}/gear`);
  await page.locator('.plain').getByRole('link', { name: 'The Heron' }).click();
  await page.waitForURL('**/gear/the-heron');
  await page.getByText('It goes where I look.').waitFor();
});

test('without a photo it is the list, and that says which bag a thing is in', async (t) => {
  const { page } = await open(t, WEEKEND, { viewport: WIDE, before: withKit((kit) => { kit.photos = []; }) });
  assert.equal(await page.locator('.packed').count(), 0);
  await page.locator('.kind').getByText('Goosewell Feather 5, Saddle bag').waitFor();
  await fits(page, 'a kit without photos');
});

test('a photo without bags is only looked at, and one not traced yet has the list of bags', async (t) => {
  const bare = await open(t, WEEKEND, { viewport: WIDE, before: withKit((kit) => { kit.bags = []; for (const p of kit.photos) p.outlines = []; }) });
  assert.equal(await bare.page.locator('.packed img').count(), 2);
  assert.equal(await bare.page.locator('.inside, .bag').count(), 0);
  const untraced = await open(t, WEEKEND, { viewport: WIDE, before: withKit((kit) => { for (const p of kit.photos) p.outlines = []; }) });
  await untraced.page.getByText('Choose a bag to look inside.').waitFor();
  await bagIn(untraced.page, 'Saddle bag').click();
  assert.equal(await inside(untraced.page), 'Saddle bag');
});

test('an earlier address leads on, an unknown one says so, and one without an answer can be tried again', async (t) => {
  const earlier = await open(t, '/gear/two-nights-by-bike');
  assert.equal(earlier.page.url(), APP + WEEKEND);
  for (const [path, mock] of [['/gear/never-was', 'full'], ['/gear', 'empty'], [WEEKEND, 'one']]) {
    const { page, status } = await open(t, path, { mock });
    assert.equal(status, 404, path);
    assert.equal(await page.getByRole('heading', { level: 1 }).textContent(), 'Not found');
    if (mock !== 'full') assert.equal(await page.getByRole('link', { name: 'Gear' }).count(), 0);
  }
  const { page, status } = await open(t, '/gear/two-nights-by-bike', { mock: 'down' });
  assert.equal(status, 503);
  await page.getByText("This kit can't be loaded right now.").waitFor();
  await page.context().addCookies([{ name: 'mock', value: 'full', url: APP }]);
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.waitForURL(`**${WEEKEND}`);
  await bagOn(page, 'Saddle bag').waitFor();
});
