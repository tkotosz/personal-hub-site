import { expect, it } from 'vitest';
import { mockData } from '../../mock/data.ts';
import { PICTURES, trailShown, tripShown } from './shown.ts';

const { trips, trails } = mockData('https://site.test');

it('gives the kit a trip as it draws it', () => {
  const trip = tripShown(trips.find((t) => t.slug === 'copper-kettle-way-2026')!);
  const photo = trip.days[0].photos[1];
  expect([photo.width, photo.height]).toEqual([1200, 1600]);
  expect(PICTURES.small(photo)).toMatch(/^https:\/\/site\.test\/pictures\/[0-9a-f]{32}\/small$/);
  expect(PICTURES.large(trip.cover!)).toMatch(/\/large$/);
  expect(PICTURES.clip!(photo, () => {}, new AbortController().signal)).toMatch(/^https:\/\/site\.test\/pictures\/[0-9a-f]{32}\/clip$/);
  expect(trip.days[0].photos.map((p) => p.hasClip)).toEqual([false, false, true]);
  expect(tripShown({ ...trips[0], cover: null }).cover).toBeNull();
  expect(trip.days.map((d) => d.photos.findIndex((p) => p.id === d.mainPhotoId))).toEqual([2, -1, -1, -1, -1]);
});

it('gives the kit a trail in its own words', () => {
  const trail = trailShown(trails.find((t) => t.slug === 'lantern-way')!);
  expect(trail.kind).toBe('ON_FOOT');
  expect(trailShown(trails.find((t) => t.slug === 'duck-round')!).kind).toBe('BY_BIKE');
  expect(trail.stamps[0]).toMatchObject({ name: 'The old mill', stampedOn: '2025-09-14' });
  expect(trail.outings[0].activity).toMatchObject({ name: 'First steps', distanceMeters: 10_400, elevationGainMeters: 260 });
  expect(trail.outings[2].photos[1].photo.height).toBe(1600);
  expect(trail.outings[2].mainPhotoId).toBe(trail.outings[2].photos[1].photo.id);
});
