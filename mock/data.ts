import type { Adventure, Area, Outing, Peak, Photo, Picture, Plan, Summit, Town, Trail, TrailStage, Trip, TripActivity, TripDay, Weather } from '../shared/answers.ts';
import { mockLakes } from './lakes.ts';
import { block, encoded, heights, pictureName, way, type Place } from './world.ts';

/**
 * Invented adventures: a finished trip with a day of every kind, a trip that still goes on, a trail in the middle (a stage done in
 * two outings, one begun, two ahead), a trail nothing was done of, and a finished one by bike. Trips still to come, of some of which
 * little is known. And invented places, and ways.
 */
const [MILL, GEESE, FERN, QUINCE, HILL, COPPER, SEA]: Place[] = [[45.1, 5.2], [45.2, 5.38], [45.32, 5.58], [45.36, 5.75], [45.46, 5.98], [45.38, 6.2], [45.3, 6.5]];
const [HERON, REED, DUNE]: Place[] = [[44.72, 5.5], [44.66, 5.86], [44.8, 6.2]];

/** `origin`: the addresses of pictures are whole ones, as the real API gives them. */
export function mockData(origin: string) {
  const picture = (name: string, [width, height] = [1600, 1200]): Picture => {
    const address = `${origin}/pictures/${pictureName(name)}`;
    return { small: `${address}/small`, large: `${address}/large`, width, height };
  };
  const photo = (name: string, caption: string | null = null, position: Place | null = null, isTall = false): Photo =>
    ({ id: pictureName(`${name}-id`).slice(0, 12), isVideo: false, hasClip: false, caption, position: position === null ? null : { latitude: position[0], longitude: position[1] }, picture: picture(name, isTall ? [1200, 1600] : undefined) });
  /** One without a clip is still waiting for it. */
  const video = (name: string, hasClip: boolean): Photo => ({ ...photo(name), isVideo: true, hasClip });
  const towns = (...names: string[]): Town[] => names.map((name) => ({ name, isFirst: true }));
  const summit = (name: string, elevationMeters: number | null, [latitude, longitude]: Place, isPass = false): Summit => ({ name, isPass, elevationMeters, latitude, longitude, isFirst: true });
  const weather = (temperatureCelsius: number, sky: Weather['sky']): Weather =>
    ({ temperatureCelsius, lowestCelsius: temperatureCelsius - 3, highestCelsius: temperatureCelsius + 4, sky, daylight: true, windMetersPerSecond: 4, gustsMetersPerSecond: 7, windDirectionDegrees: 270 });
  const activity = (sport: string, name: string, km: number, hours: number, line: Place[], [from, to, top]: number[]): TripActivity =>
    ({ sport, name, distanceMeters: km * 1000, durationSeconds: hours * 3600, route: line.length === 0 ? [] : [encoded(line)], heights: heights(from, to, top, 100) });
  const day = (number: number, date: string, climb: number, activities: TripActivity[], more: Partial<TripDay> = {}): TripDay => ({
    number, day: date, title: null, note: null, sport: activities[0]?.sport ?? null,
    distanceMeters: activities.reduce((sum, a) => sum + a.distanceMeters, 0), durationSeconds: activities.reduce((sum, a) => sum + a.durationSeconds, 0), elevationGainMeters: climb,
    activities, weather: null, towns: [], summits: [], photos: [], mainPhotoId: null, ...more,
  });
  const trip = (slug: string, name: string, text: string | null, cover: Photo | null, isOver: boolean, days: TripDay[]): Trip => ({
    slug, name, text, cover, days, state: isOver ? 'FINISHED' : 'ONGOING', from: days[0].day, to: isOver ? days.at(-1)!.day : null,
    distanceMeters: days.reduce((sum, d) => sum + d.distanceMeters, 0), durationSeconds: days.reduce((sum, d) => sum + d.durationSeconds, 0), elevationGainMeters: days.reduce((sum, d) => sum + d.elevationGainMeters, 0),
  });

  const kettle = trip('copper-kettle-way-2026', 'The Copper Kettle Way', 'From the old mill to the sea, with one hill in between that was <higher> than it looked & steeper.\nThe huts were all open.', photo('kettle-cover', 'Fog below, sun above', HILL), true, [
    day(1, '2026-05-01', 410, [activity('cycling', 'Morning ride', 62.4, 5.25, way(MILL, FERN), [210, 380, 120])], {
      title: 'Along the canal', note: 'Flat all morning. The bakery in Lower Whistle opens at six, and it is worth it.', weather: weather(13, 'PARTLY_CLOUDY'),
      towns: towns('Lower Whistle', 'Upper Whistle', 'Little Lantern', 'Oldbridge', 'Marmalade'), photos: [photo('k1a', 'The kettle at the crossroads'), photo('k1b', null, GEESE, true), video('k1c', true)], mainPhotoId: photo('k1c').id,
    }),
    day(2, '2026-05-02', 980, [activity('hiking', 'Up Kettle Hill', 14.8, 6.5, way(FERN, HILL), [380, 1290, 40])], {
      title: 'Up Kettle Hill', note: 'Nothing to see for two hours, then everything.', weather: weather(9, 'FOG'), summits: [summit('Kettle Hill', 1345, HILL), summit('Goose Saddle', null, QUINCE, true)], photos: [photo('kettle-cover', 'Fog below, sun above', HILL), video('k2b', false)],
    }),
    day(3, '2026-05-03', 0, []),
    day(4, '2026-05-04', 260, [activity('cycling', 'Down to the harbor', 48.2, 4, way(HILL, COPPER), [1290, 240, 0]), activity('open_water_swimming', 'A swim before dinner', 0.9, 0.5, [], [0, 0, 0])], { title: 'Down to the harbor', weather: weather(17, 'CLEAR'), towns: [{ name: 'Marmalade' }] }),
    day(5, '2026-05-05', 540, [activity('cycling', 'To the lighthouse', 51.3, 4.5, way(COPPER, SEA), [240, 5, 180])], { title: 'To the lighthouse', towns: towns('Harbor of Lanterns'), photos: [photo('k5a', 'The end of the road', SEA)] }),
  ]);
  const heron = trip('heron-coast-2026', 'Winter on the Heron Coast', 'On foot from bird hide to bird hide.', photo('heron-cover'), false, [
    day(1, '2026-12-27', 90, [activity('hiking', 'Reeds and frost', 19.5, 5, way(HERON, REED), [4, 8, 12])], { title: 'Reeds and frost', weather: weather(-1, 'CLEAR'), towns: towns('Reedwick'), photos: [photo('h1a', 'Ice on the reeds')] }),
    day(2, '2026-12-28', 120, [activity('hiking', 'Over the dunes', 22.1, 6, way(REED, DUNE), [8, 5, 30])], { title: 'Over the dunes', weather: weather(2, 'SNOW'), photos: [photo('h2a')] }),
  ]);

  /** A stage has a point every 100 meters. `done`: from one share of it to another. */
  const stage = (number: number, name: string, km: number, climbMeters: number, from: Place, to: Place, [low, high, top]: number[], ...done: [number, number][]): TrailStage => ({
    number, name, distanceMeters: km * 1000, climbMeters, isDone: done.some(([a, b]) => a === 0 && b === 1), doneParts: done.map(([a, b]) => ({ from: Math.round(a * km * 10), to: Math.round(b * km * 10) })),
    route: encoded(way(from, to, km * 10)), heights: heights(low, high, top, km * 10 + 1),
  });
  const outing = (number: number, date: string, name: string, km: number, hours: number, climb: number | null, stages: number[], more: Partial<Outing> = {}): Outing =>
    ({ number, day: date, name, sport: 'hiking', distanceMeters: km * 1000, durationSeconds: hours * 3600, elevationGainMeters: climb, note: null, stages, onTrailMeters: km * 940, towns: [], summits: [], photos: [], mainPhotoId: null, ...more });
  /** Where a stage begins: how far along the trail stamps and photos are is measured from its start. */
  const startOf = (stages: TrailStage[], number: number) => stages.reduce((sum, s) => sum + (s.number < number ? s.distanceMeters : 0), 0);
  const trail = (slug: string, name: string, kind: Trail['kind'], text: string | null, source: Trail['source'], officialMeters: number | null, cover: Photo | null, stages: TrailStage[], stamps: [string, number, number, string | null][], outings: Outing[]): Trail => {
    const doneMeters = stages.reduce((sum, s) => sum + s.doneParts.reduce((part, p) => part + (p.to - p.from) * 100, 0), 0);
    return {
      slug, name, kind, text, source, officialMeters, cover, stages, outings, doneMeters, distanceMeters: stages.reduce((sum, s) => sum + s.distanceMeters, 0),
      state: stages.every((s) => s.isDone) ? 'FINISHED' : doneMeters > 0 ? 'ONGOING' : 'PLANNED',
      stamps: stamps.map(([stamp, number, share, passedOn]) => {
        const index = Math.round(share * (stages[number - 1].heights.length - 1));
        const [latitude, longitude] = way(...ends(number), stages[number - 1].heights.length - 1)[index];
        return { name: stamp, stage: number, alongMeters: startOf(stages, number) + index * 100, passedOn, latitude, longitude };
      }),
    };
  };
  const LANTERN_STOPS = [MILL, GEESE, FERN, QUINCE, HILL, COPPER, SEA];
  const ends = (number: number): [Place, Place] => [LANTERN_STOPS[number - 1], LANTERN_STOPS[number]];

  const lantern = trail('lantern-way', 'The Lantern Way', 'TRAIL_ON_FOOT', 'From the old mill to the sea, a few days every year.', { name: 'Friends of the Lantern Way', url: 'https://lanterns.example.com/' }, 128_000, photo('lantern-cover'), [
    stage(1, 'Old Mill – Three Geese', 18, 420, MILL, GEESE, [210, 320, 90], [0, 1]),
    stage(2, 'Three Geese – Fernhollow', 22, 610, GEESE, FERN, [320, 380, 160], [0, 1]),
    stage(3, 'Fernhollow – Quince', 15, 280, FERN, QUINCE, [380, 410, 60], [0, 1]),
    stage(4, 'Quince – Kettle Hill', 24, 1130, QUINCE, HILL, [410, 1290, 40], [0, 0.4]),
    stage(5, 'Kettle Hill – Copperton', 20, 260, HILL, COPPER, [1290, 240, 0]),
    stage(6, 'Copperton – Harbor of Lanterns', 26, 540, COPPER, SEA, [240, 5, 180]),
  ], [
    ['The old mill', 1, 0, '2025-09-14'], ['Bakery', 1, 0.5, '2025-09-14'], ['Three Geese', 1, 1, '2025-10-04'], ['Lookout tower', 2, 0.6, '2026-03-08'], ['Fernhollow', 3, 0, '2026-03-08'],
    ['Quince', 4, 0, '2026-03-08'], ['Fog Hut', 4, 0.7, null], ['Kettle Hill', 5, 0, null], ['Copperton', 6, 0, null], ['Lighthouse', 6, 1, null],
  ], [
    outing(1, '2025-09-14', 'First steps', 10.4, 3, 260, [1], { photos: [{ photo: photo('l1a', null, [45.13, 5.24]), stage: 1, alongMeters: 4200 }] }),
    outing(2, '2025-10-04', 'On from the bakery', 14.9, 4, 240, [1], { sport: 'walking', towns: towns('Three Geese') }),
    outing(3, '2026-03-08', 'Two stages in a day', 38.1, 11, 905, [2, 3], {
      note: 'Up before the owls. The last hour was in the dark, and nobody minded.', towns: towns('Fernhollow', 'Quince'), summits: [summit('Owl Rock', 548, FERN)],
      photos: [{ photo: photo('l3a', 'Owl Rock', [45.26, 5.46]), stage: 2, alongMeters: 27_000 }, { photo: photo('l3b', null, [45.33, 5.6], true), stage: 3, alongMeters: 42_100 }], mainPhotoId: photo('l3b').id,
    }),
    outing(4, '2026-04-18', 'Into the fog', 19.8, 5, null, [4], { photos: [{ photo: photo('l4a', null, [45.39, 5.81]), stage: 4, alongMeters: 61_100 }] }),
  ]);
  const goose = trail('goose-round', 'The Goose Round', 'TRAIL_BY_BIKE', null, { name: 'Goose Trails', url: 'https://geese.example.com/trails/round' }, null, null, [
    stage(1, 'Reedwick – Dunes', 38, 210, REED, DUNE, [8, 5, 60]), stage(2, 'Dunes – Harbor of Lanterns', 55, 480, DUNE, SEA, [5, 5, 240]),
  ], [], []);
  const duck = trail('duck-round', 'The Duck Round', 'TRAIL_BY_BIKE', 'Around three ponds before lunch.', { name: 'The Duck Society', url: 'https://ducks.example.com/' }, null, photo('duck-cover', null, null, true), [
    stage(1, 'Old Mill – Heron Coast', 45, 300, MILL, HERON, [210, 4, 60], [0, 1]), stage(2, 'Heron Coast – Old Mill', 48, 420, HERON, MILL, [4, 210, 90], [0, 1]),
  ], [], [outing(1, '2024-06-08', 'All of it at once', 96, 7, 760, [1, 2], { sport: 'cycling' })]);

  const ofTrip = (t: Trip): Adventure => ({
    slug: t.slug, kind: 'TRIP', state: t.state, name: t.name, text: t.text, from: t.from, to: t.to, dayCount: t.days.length, distanceMeters: t.distanceMeters, doneMeters: t.distanceMeters, elevationGainMeters: t.elevationGainMeters,
    cover: t.cover?.picture ?? null, done: t.days.flatMap((d) => d.activities.flatMap((a) => a.route)), ahead: [], trail: null,
  });
  const ofTrail = (t: Trail): Adventure => {
    const all = t.stages.flatMap((s) => s.heights);
    const line = (s: TrailStage, from: number, to: number) => encoded(way(...STAGE_ENDS[t.slug][s.number - 1], s.heights.length - 1).slice(from, to + 1));
    const next = t.stages.find((s) => !s.isDone);
    const last = t.outings.at(-1);
    return {
      slug: t.slug, kind: t.kind, state: t.state, name: t.name, text: t.text, from: t.outings[0]?.day ?? null, to: t.state === 'FINISHED' ? last!.day : null, dayCount: t.outings.length,
      distanceMeters: t.distanceMeters, doneMeters: t.doneMeters, elevationGainMeters: t.outings.reduce((sum, o) => sum + (o.elevationGainMeters ?? 0), 0), cover: t.cover?.picture ?? null,
      done: t.stages.flatMap((s) => s.doneParts.map((p) => line(s, p.from, p.to))),
      ahead: t.stages.filter((s) => !s.isDone).map((s) => line(s, s.doneParts.at(-1)?.to ?? 0, s.heights.length - 1)),
      trail: {
        officialMeters: t.officialMeters, doneStageCount: t.stages.filter((s) => s.isDone).length, stampCount: t.stamps.length, passedStampCount: t.stamps.filter((s) => s.passedOn !== null).length,
        stages: t.stages.map((s) => ({ number: s.number, distanceMeters: s.distanceMeters, isDone: s.isDone, doneShares: s.doneParts.flatMap((p) => [p.from, p.to].map((n) => n / (s.heights.length - 1))) })),
        heights: Array.from({ length: 240 }, (_, i) => all[Math.round((i / 239) * (all.length - 1))]),
        next: next === undefined ? null : { number: next.number, name: next.name, distanceMeters: next.distanceMeters, climbMeters: next.climbMeters },
        lastOuting: last === undefined ? null : { name: last.name, day: last.day, picture: last.photos[0]?.photo.picture ?? null },
      },
    };
  };
  const STAGE_ENDS: Record<string, [Place, Place][]> = {
    'lantern-way': [1, 2, 3, 4, 5, 6].map(ends), 'goose-round': [[REED, DUNE], [DUNE, SEA]], 'duck-round': [[MILL, HERON], [HERON, MILL]],
  };

  const area = (name: string, strength: number, ...[south, west, north, east]: [number, number, number, number]): Area => ({ name, strength, shape: [encoded(block(south, west, north, east), 4)] });
  const peaks: Peak[] = [summit('Kettle Hill', 1345, HILL), summit('Owl Rock', 548, FERN), summit('Goose Saddle', null, QUINCE, true)].map(({ isFirst: _, ...peak }) => peak);
  const countries = [area('Lanternland', 5, 44.95, 4.9, 45.8, 6.1), area('Heronia', 3, 44.4, 5.1, 44.95, 6.7), area('The Far Coast', 1, 44.95, 6.1, 45.7, 7)];
  const regions = [area('Old Mill Vale', 5, 45, 5, 45.3, 5.6), area('Kettle Hills', 4, 45.3, 5.4, 45.6, 6.1), area('Reedlands', 2, 44.5, 5.3, 44.8, 6)];
  const townAreas = [area('Fernhollow', 3, 45.3, 5.55, 45.33, 5.6), area('Quince', 2, 45.35, 5.73, 45.37, 5.77), area('Reedwick', 1, 44.65, 5.84, 44.67, 5.88), area('Three Geese', 4, 45.19, 5.36, 45.21, 5.4)];

  const plans: Plan[] = [
    { name: 'The Long Way to Quince', summary: 'From the lighthouse back to the old mill, with the sea on the left for <most> of it & no hurry.', month: '2027-06', distanceMeters: 340_000 },
    { name: 'Three Ponds and a Ferry', summary: null, month: '2027-08', distanceMeters: 1_120_000 },
    { name: 'Over Goose Saddle', summary: 'On foot, when the heather is out.', month: '2027-09', distanceMeters: 0 },
  ];

  return {
    adventures: [ofTrip(heron), ofTrail(lantern), ofTrail(goose), ofTrip(kettle), ofTrail(duck)],
    plans,
    trips: [heron, kettle],
    trails: [lantern, goose, duck],
    lakes: mockLakes(photo),
    /** Addresses adventures had before. */
    moved: { 'lantern-trail': 'lantern-way', 'kettle-2026': 'copper-kettle-way-2026' } as Record<string, string>,
    places: { countryCount: countries.length, townCount: townAreas.length, summitCount: peaks.length, countries, regions, towns: townAreas, summits: peaks },
    routes: { lines: [way(MILL, HILL, 60, 0.05), way(FERN, REED, 60, 0.04), way(HERON, SEA, 80, 0.06), way(QUINCE, GEESE, 40, 0.03), way(DUNE, COPPER, 60, 0.05)].map((l) => encoded(l, 4)).sort() },
  };
}
export type MockData = ReturnType<typeof mockData>;
