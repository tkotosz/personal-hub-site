// The page of a trip of one day, laid out as a trail: the day by the clock, the map, the heights, and what is there when something is not known.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fits, open, PHONE, setUp, WIDE } from './app.mjs';

setUp();
const PATH = '/adventures/kettle-hill-in-a-day-2026';
const NARROW = { width: 375, height: 812 };
const TABLET = { width: 768, height: 1024 };
const climb = (page) => page.getByRole('img', { name: /^Heights along the way/ });
const textOf = async (page) => (await page.locator('#root').innerText()).replace(/[\u202f\u00a0]/g, ' ');
/** The trip with something changed, as the API answers it. */
const withTrip = (change) => (page) =>
  page.route('**/graphql?*', async (route) => {
    const response = await route.fetch();
    const answer = await response.json();
    if (answer.data?.publicTrip) change(answer.data.publicTrip);
    await route.fulfill({ response, json: answer });
  });

for (const viewport of [NARROW, TABLET, WIDE]) {
  test(`one day has its climb and its clock, ${viewport.width} pixels wide`, async (t) => {
    // far from where it was: the times are those of the trip
    const { page } = await open(t, PATH, { viewport, reducedMotion: 'reduce', timezoneId: 'Pacific/Auckland' });
    await climb(page).waitFor();
    assert.match((await climb(page).getAttribute('aria-label')).replace(/[\u202f\u00a0]/g, ' '), /: 9\d m at the start, 1 345 m on Kettle Hill, 187 km in all$/);
    const text = await textOf(page);
    for (const words of ['Up Kettle Hill in a Day', '13 June 2026', 'So: one day, all of the canal, and then up.', '187 km', '1 480 m', '231 m', 'Forty rolls', 'Lower Whistle', '05:48', 'Set off', '19:12', 'Arrived at the top, Kettle Hill', '08:10']) assert.ok(text.includes(words), words);
    assert.ok(text.indexOf('05:48') < text.indexOf('08:10') && text.indexOf('08:10') < text.indexOf('19:12'));
    assert.doesNotMatch(text, /Day 1|1 day|whole trip/i);
    const box = await climb(page).boundingBox();
    assert.ok(box.width > viewport.width * 0.85, 'it is as wide as the page');
    await fits(page, 'the page of one day');
  });
}

test('the climb says how far and how high, and where that is on the map', async (t) => {
  const { page } = await open(t, PATH, { viewport: WIDE, reducedMotion: 'reduce' });
  await page.locator('canvas.maplibregl-canvas').waitFor();
  const box = await climb(page).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 20);
  await page.getByText(/^9[34](\.\d)? km, \d+ m$/).waitFor();
  const dot = page.locator('.trail-dot');
  const [halfway] = [await dot.boundingBox()];
  await page.mouse.move(box.x + box.width * 0.98, box.y + box.height - 20);
  await page.getByText(/^18\d(\.\d)? km, 1\s\d{3} m$/).waitFor();
  const near = await dot.boundingBox();
  assert.ok(Math.hypot(near.x - halfway.x, near.y - halfway.y) > 40, 'the dot went along');
  await page.mouse.move(box.x + 10, 5);
  await dot.waitFor({ state: 'detached' });
});

test('a time below the heights leads to its moment, and a photo of it opens', async (t) => {
  for (const viewport of [NARROW, WIDE]) {
    const { page } = await open(t, PATH, { viewport, reducedMotion: 'reduce' });
    await page.locator('canvas.maplibregl-canvas').waitFor();
    await page.getByRole('button', { name: 'The day at 19:12' }).click();
    await page.locator('.trip-clock > li.on').filter({ hasText: '19:12' }).waitFor();
    await page.locator('.trail-dot').waitFor();
    const viewer = page.getByRole('dialog');
    await page.getByRole('button', { name: 'There it is' }).first().click();
    await viewer.getByText('There it is').waitFor();
    await viewer.getByText(/16:20/).waitFor();
    assert.doesNotMatch(await viewer.innerText(), /Day 1/);
  }
});

test('what is not known of the day leaves no hole', async (t) => {
  for (const viewport of [NARROW, WIDE]) {
    const page = async (change) => (await open(t, PATH, { viewport, reducedMotion: 'reduce', before: withTrip(change) })).page;
    const flat = await page((trip) => { trip.days[0].activities[0].heights = []; });
    await flat.getByText('Arrived').waitFor();
    assert.equal(await climb(flat).count(), 0);

    // as a copy from before, which has none of it
    const before = await page((trip) => {
      const [day] = trip.days;
      for (const it of [trip, ...day.activities, ...day.photos]) for (const key of ['timeZone', 'startedAt', 'endedAt', 'takenAt', 'alongMeters']) if (key in it) it[key] = null;
    });
    await climb(before).waitFor();
    assert.doesNotMatch(await textOf(before), /\d\d:\d\d|Set off|Arrived/);
    assert.ok((await before.locator('.trip-shot').count()) > 2, 'its photos are there, all together');

    const unended = await page((trip) => { trip.cover = null; trip.days[0].activities[0].endedAt = null; });
    await unended.getByText('Set off').waitFor();
    assert.equal(await unended.getByText('Arrived').count(), 0);
  }
});

test('a longer trip tells no time and has its days', async (t) => {
  for (const viewport of [PHONE, WIDE]) {
    const { page } = await open(t, '/adventures/copper-kettle-way-2026', { viewport, reducedMotion: 'reduce' });
    assert.doesNotMatch(await textOf(page), /\d\d:\d\d/);
    assert.equal(await climb(page).count(), 0);
    await page.getByRole('region', { name: 'Day 2' }).waitFor();
    await page.getByRole('button', { name: 'The kettle at the crossroads' }).first().click();
    assert.doesNotMatch(await page.getByRole('dialog').innerText(), /\d\d:\d\d/);
  }
});

test('a trip that goes on and has one day so far is not one of a day', async (t) => {
  const { page } = await open(t, '/adventures/heron-coast-2026', { reducedMotion: 'reduce', before: withTrip((trip) => { trip.days.length = 1; }) });
  await page.getByRole('region', { name: 'Day 1' }).waitFor();
  assert.equal(await climb(page).count(), 0);
});
