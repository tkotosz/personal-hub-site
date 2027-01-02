import type { Lake, LakePage, Lakes, Lap, LapSums, Photo } from '../shared/answers.ts';
import { water } from './water.ts';
import { encoded, type Place } from './world.ts';

/**
 * Invented lakes, the same as in the mock of personal-hub-admin: eight on the list, four of them ridden around. Mirror Lake has a page:
 * nine laps over the years, the first in five days, one that is not the fastest for a reason, and one that was a part of a longer ride.
 * Fog Mere was only a part of a longer ride, and of Marmalade Lake no way is known.
 */
type Ride = [day: string, kilometers: number, hours: number, climb: number | null];
/** `photos`: how far along the lap they were taken, as shares of it. */
type Ridden = { name: string; rides: Ride[]; rideKilometers?: number; notFastestBecause?: string; photos?: number[] };

const lap = (name: string, ride: Ride, more: Partial<Ridden> = {}): Ridden => ({ name, rides: [ride], ...more });
const MIRROR: Ridden[] = [
  { name: 'The first time around', photos: [0.05, 0.31, 0.64], rides: [['2021-06-14', 22.4, 2.1, 90], ['2021-06-15', 18.9, 1.7, 60], ['2021-06-16', 14.2, 1.4, 45], ['2021-06-17', 20.6, 2.2, 210], ['2021-06-18', 23.3, 2, 80]] },
  lap('Around it in a day', ['2022-05-21', 98.3, 6.4, 480], { photos: [0.13, 0.57] }),
  lap('Lap with a headwind', ['2023-06-10', 97.1, 5.9, 470]),
  lap('Before the storm', ['2023-09-02', 96.8, 5.35, 465]),
  lap('The quick one', ['2024-04-27', 92.6, 4.45, 430], { notFastestBecause: 'I forgot to resume after the pier: about 4 km are not recorded.' }),
  lap('Warm water, cold wind', ['2024-08-11', 97.5, 5.2, 470]),
  lap('Around Mirror Lake', ['2025-06-07', 96.9, 4.72, 468], { photos: [0.08, 0.38, 0.63] }),
  lap('To Northtown the long way', ['2025-09-13', 95.2, 5.6, 455], { rideKilometers: 182.4 }),
  lap('Last warm day', ['2026-10-04', 99.4, 5.05, 490]),
];
const PAGE_SLUG = 'around-mirror-lake';

const sumOf = <T>(all: T[], of: (one: T) => number) => all.reduce((sum, one) => sum + of(one), 0);

/** `photo`: makes the invented photo with this name. */
export function mockLakes(photo: (name: string, caption: string | null, position: Place, isTall: boolean) => Photo) {
  const lapsOf = (shape: ReturnType<typeof water>, ridden: Ridden[]): Lap[] => {
    const laps = ridden.map(({ name, rides, rideKilometers, notFastestBecause, photos = [] }): Lap => {
      const all = sumOf(rides, ([, kilometers]) => kilometers);
      let from = 0;
      const lines = rides.map(([, kilometers]) => shape.way(from, (from += kilometers / all), kilometers));
      const line = lines.flat();
      return {
        name, from: rides[0][0], to: rides.at(-1)![0], dayCount: rides.length, distanceMeters: Math.round(all * 1000), durationSeconds: Math.round(sumOf(rides, ([, , hours]) => hours * 3600)),
        elevationGainMeters: rides.some(([, , , climb]) => climb === null) ? null : sumOf(rides, ([, , , climb]) => climb!), rideMeters: rideKilometers === undefined ? null : Math.round(rideKilometers * 1000),
        isFastest: false, notFastestBecause: notFastestBecause ?? null, route: lines.map((one) => encoded(one)),
        photos: photos.map((share, i) => photo(`lap-${rides[0][0]}-${i}`, null, line[Math.floor(share * line.length)], i === 2)),
      };
    });
    const fastest = single(laps).toSorted((a, b) => a.durationSeconds - b.durationSeconds)[0];
    return laps.map((one) => ({ ...one, isFastest: one === fastest }));
  };
  const lake = (name: string, shape: Parameters<typeof water>[0], ridden: Ridden[] = [], hasWay = true): { lake: Lake; laps: Lap[] } => {
    const drawn = water(shape);
    const laps = lapsOf(drawn, ridden);
    const way = (single(laps).at(-1) ?? laps.at(-1))?.route ?? (hasWay ? [encoded(drawn.way(0, 1))] : []);
    return { lake: { name, loopMeters: shape.loopKilometers * 1000, outline: drawn.outline.map((ring) => encoded(ring)), way, sums: sumsOf(laps), pageSlug: null }, laps };
  };
  const mirror = lake('Mirror Lake', { at: [45.62, 5.42], loopKilometers: 96, stretch: 3.1, turn: 24, bays: 1 }, MIRROR);
  const others = [
    lake('Lantern Lake', { at: [45.02, 5.95], loopKilometers: 74, stretch: 2, turn: -38, bays: 2.2 }, [lap('All the lanterns', ['2025-08-23', 75.6, 4.3, 610])]),
    lake('Umbrella Water', { at: [45.55, 6.35], loopKilometers: 52, stretch: 2.6, turn: 70, bays: 4.1, isCut: true }),
    lake('Kettle Pond', { at: [45.3, 5.05], loopKilometers: 31, stretch: 1.7, turn: 10, bays: 3.3 }, [lap('Once around the pond', ['2024-05-19', 31.8, 1.75, 140]), lap('Two kettles', ['2026-04-12', 30.9, 1.6, 150], { rideKilometers: 88.5 })]),
    lake('Three Geese Reservoir', { at: [45.18, 6.62], loopKilometers: 24, stretch: 2.2, turn: -15, bays: 5.2 }),
    lake('Fog Mere', { at: [44.86, 5.3], loopKilometers: 14, stretch: 1.5, turn: 50, bays: 0.4 }, [lap('Through the fog and home', ['2025-11-02', 14.3, 0.8, null], { rideKilometers: 128.2 })]),
    lake('Marmalade Lake', { at: [44.78, 6.12], loopKilometers: 9, stretch: 1.3, turn: 0, bays: 2.9 }, [], false),
    lake('Quince Pond', { at: [45.36, 5.72], loopKilometers: 6, stretch: 1.6, turn: -60, bays: 1.8 }),
  ].map((one) => one.lake);

  const { name, pageSlug: _, ...ofMirror } = mirror.lake;
  const photos = mirror.laps.flatMap((one) => one.photos);
  const page: LakePage = { ...ofMirror, slug: PAGE_SLUG, name: `Around ${name}`, text: 'The first time took five days. Now it fits between two meals.', cover: photos[Math.floor(photos.length / 2)], laps: mirror.laps };
  const list: Lakes = { title: 'Eight lakes worth riding around', text: 'All of them less than a day from Northtown.', lakes: [{ ...mirror.lake, pageSlug: PAGE_SLUG }, ...others] };
  return { list, page, /** The address the page had before. */ moved: 'laps-of-mirror-lake' };
}
export type MockLakes = ReturnType<typeof mockLakes>;

/** Those that may be the fastest: ridden in one day, as a ride of their own, and without a reason against it. */
const single = (laps: Lap[]) => laps.filter((one) => one.from === one.to && one.rideMeters === null && one.notFastestBecause === null);

function sumsOf(laps: Lap[]): LapSums {
  const [first, last, fastest] = [laps[0], laps.at(-1), laps.find((one) => one.isFastest)];
  return {
    count: laps.length, distanceMeters: sumOf(laps, (one) => one.distanceMeters), durationSeconds: sumOf(laps, (one) => one.durationSeconds), fastestSeconds: fastest?.durationSeconds ?? null,
    elevationGainMeters: (fastest ?? last)?.elevationGainMeters ?? null, firstFrom: first?.from ?? null, firstTo: first?.to ?? null, lastTo: last?.to ?? null,
    rideMeters: laps.every((one) => one.rideMeters !== null) ? (last?.rideMeters ?? null) : null,
  };
}
