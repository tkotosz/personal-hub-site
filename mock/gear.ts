import type { Bag, Group, Kit, KitPhoto, Line, Picture, Sum } from '../shared/answers.ts';
import { pictureName } from './world.ts';

/**
 * Invented kits: a bike packed for a weekend (two drawn photos with the outlines of its bags), a hike with a summer and a winter
 * version, and the bike itself. The drawings are made from the same outlines the API gives, so a bag is where its outline is.
 */
type Spot = [x: number, y: number];
const [WIDTH, HEIGHT] = [1500, 1050];

/** A closed smooth line through some points, of absolute points, as the service keeps it. */
function smooth(points: Spot[]): string {
  const at = (i: number) => points[(i + points.length) % points.length];
  const curves = points.map((from, i) => {
    const [before, to, after] = [at(i - 1), at(i + 1), at(i + 2)];
    const numbers = [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6, to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6, ...to].map(Math.round);
    return `C${numbers.join(' ')}`;
  });
  return `M${points[0].join(' ')}${curves.join('')}Z`;
}
const straight = (points: Spot[]): string => `M${points.map((p) => p.join(' ')).join('L')}Z`;
const mirrored = (points: Spot[]): Spot[] => points.map(([x, y]): Spot => [WIDTH - x, y]).reverse();

/** Where the bags are, seen from the right; from the left it is the other way round. */
const ON_BIKE: Record<string, Spot[]> = {
  'Saddle bag': [[330, 395], [420, 345], [560, 380], [610, 440], [560, 490], [430, 500], [335, 470]],
  'Frame bag': [[640, 480], [780, 462], [925, 465], [915, 520], [850, 590], [760, 660], [700, 620]],
  'Handlebar roll': [[1010, 385], [1080, 350], [1165, 375], [1180, 450], [1120, 500], [1035, 480]],
  'Fork bag': [[1085, 560], [1150, 545], [1195, 640], [1205, 745], [1140, 760], [1095, 670]],
};
const IN_PACK: Record<string, Spot[]> = {
  Lid: [[590, 250], [740, 205], [900, 245], [925, 320], [760, 350], [575, 325]],
  'Main compartment': [[570, 370], [750, 385], [930, 365], [965, 600], [950, 820], [750, 860], [550, 820], [535, 600]],
  'Side pocket': [[975, 610], [1040, 600], [1065, 700], [1050, 810], [975, 815]],
};
const outlined = (shapes: Record<string, Spot[]>, names: Record<string, string> = {}, isMirrored = false) =>
  Object.entries(shapes).map(([name, points]) => ({ bag: names[name] ?? name, path: smooth(isMirrored ? mirrored(points) : points) }));

const svg = (drawn: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${drawn}</svg>`;
const BAG_COLORS = ['#4d5a3c', '#8a5a34', '#3d5568', '#7a6a3a'];
const bagsDrawn = (outlines: { path: string }[]) =>
  outlines.map(({ path }, i) => `<path d="${path}" fill="${BAG_COLORS[i % 4]}" stroke="#1c1e1a" stroke-width="5"/>`).join('');
const wheel = (x: number) =>
  `<circle cx="${x}" cy="735" r="205" fill="none" stroke="#22201d" stroke-width="26"/><circle cx="${x}" cy="735" r="186" fill="none" stroke="#a9814f" stroke-width="8"/>`
  + Array.from({ length: 14 }, (_, i) => `<path d="M${x} 735L${(x + 183 * Math.cos(i * 0.449)).toFixed(0)} ${(735 + 183 * Math.sin(i * 0.449)).toFixed(0)}" stroke="#d8d4c8" stroke-width="2"/>`).join('');
/** A bike against the evening, with these bags on it. */
function bike(outlines: { path: string }[], isMirrored: boolean): string {
  const frame = '<g fill="none" stroke="#b9c48c" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"><path d="M425 735L720 735L960 480L625 480L720 735"/><path d="M425 735L625 480L600 400M960 480L1065 735M960 480L945 410L1040 400"/></g>'
    + '<path d="M540 392L665 384" stroke="#1c1e1a" stroke-width="22" stroke-linecap="round"/><path d="M1040 400C1085 405 1090 450 1055 470" fill="none" stroke="#1c1e1a" stroke-width="16"/><circle cx="720" cy="735" r="42" fill="#2b2d28"/>';
  const drawn = `${wheel(425)}${wheel(1065)}${frame}`;
  return svg(
    '<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#7fa3b5"/><stop offset="1" stop-color="#e9c9a0"/></linearGradient></defs><rect width="1500" height="760" fill="url(#s)"/>'
    + '<path d="M0 520C260 400 420 560 700 470S1180 380 1500 520V1050H0Z" fill="#5f7a5c"/><path d="M0 840C400 800 900 880 1500 830V1050H0Z" fill="#b8a27c"/><ellipse cx="750" cy="945" rx="560" ry="26" fill="#0003"/>'
    + `${isMirrored ? `<g transform="translate(${WIDTH} 0) scale(-1 1)">${drawn}</g>` : drawn}${bagsDrawn(outlines)}`,
  );
}
const pack = (outlines: { path: string }[]): string =>
  svg(
    '<rect width="1500" height="1050" fill="#9db4bd"/><path d="M0 560L330 250L610 520L900 190L1500 600V1050H0Z" fill="#6d8390"/><path d="M0 760C400 660 1000 800 1500 700V1050H0Z" fill="#4f6a4d"/><rect x="330" y="850" width="840" height="42" rx="8" fill="#7b5a3a"/><path d="M420 892V1010M1080 892V1010" stroke="#5f442b" stroke-width="30"/>'
    + `<path d="${straight([[560, 320], [940, 320], [990, 850], [510, 850]])}" fill="#39422f"/>${bagsDrawn(outlines)}`,
  );

export function mockKits(origin: string) {
  /** Of the drawn ones, by the name in their address. */
  const drawings = new Map<string, string>();
  const address = (name: string) => `${origin}/gear/${pictureName(name)}`;
  const picture = (name: string, [width, height] = [1600, 1200]): Picture => ({ small: `${address(name)}/small`, large: `${address(name)}/large`, width, height });
  const photo = (name: string, title: string | null, outlines: KitPhoto['outlines'], drawing: string): KitPhoto => {
    drawings.set(pictureName(name), drawing);
    return { title, width: WIDTH, height: HEIGHT, outlines, picture: picture(name, [1600, 1120]) };
  };
  const scale = (grams: number): Line['weight'] => ({ grams, from: 'SCALE' });
  const maker = (grams: number): Line['weight'] => ({ grams, from: 'MAKER' });
  const line = (name: string, weight: Line['weight'], more: Partial<Line> = {}): Line =>
    ({ name, brand: null, model: null, part: null, about: null, quantity: 1, bag: null, variant: null, isWorn: false, officialLink: null, picture: null, kitSlug: null, ...more, weight });
  const sumsOf = (lines: Line[], variants: string[]): Sum[] =>
    (variants.length === 0 ? [null] : variants).map((variant) => {
      const own = lines.filter((l) => l.variant === null || l.variant === variant);
      const gramsOf = (isWorn: boolean) => own.reduce((sum, l) => sum + (l.isWorn === isWorn ? (l.weight?.grams ?? 0) * l.quantity : 0), 0);
      const openOf = (isWorn: boolean) => own.filter((l) => l.isWorn === isWorn && l.weight === null).length;
      return { variant, carriedGrams: gramsOf(false), wornGrams: gramsOf(true), carriedNotWeighed: openOf(false), wornNotWeighed: openOf(true) };
    });
  const kit = (slug: string, name: string, text: string | null, groups: [string, Line[]][], bags: [string, number | null][] = [], more: Partial<Kit> = {}): Kit => {
    const variants = more.variants ?? [];
    const lines = groups.flatMap(([, l]) => l);
    return {
      slug, name, text, describes: null, facts: [], variants, photos: [],
      sums: sumsOf(lines, variants),
      groups: groups.map(([group, l]): Group => ({ name: group, lines: l, sums: sumsOf(l, variants) })),
      bags: bags.map(([bag, liters]): Bag => ({ name: bag, liters, sums: sumsOf(lines.filter((l) => l.bag === bag), variants) })),
      ...more,
    };
  };

  const [right, left] = [outlined(ON_BIKE, { 'Fork bag': 'Fork bag, right' }), outlined(ON_BIKE, { 'Fork bag': 'Fork bag, left' }, true)];
  const weekend = kit('weekend-by-bike', 'Weekend by bike', 'Two nights out with a tent and <coffee>.\nNothing that needs a charger but the lights.', [
    ['Bags', [
      line('Saddle bag', scale(412), { brand: 'Pufferby', model: 'Long Tail 12' }),
      line('Frame bag', scale(236), { brand: 'Pufferby', model: 'Half Moon' }),
      line('Handlebar roll', maker(380), { brand: 'Larkspur', model: 'Roll 9' }),
      line('Fork bags', maker(290), { brand: 'Larkspur', model: 'Little Pair', quantity: 2 }),
    ]],
    ['Sleeping', [
      line('Tent', maker(770), { brand: 'Nordal', model: 'Owl 1', part: 'fly and inner', bag: 'Saddle bag', about: 'Dry in any rain, and up before the kettle is out.', officialLink: 'https://nordal.example.com/owl-1', picture: picture('gear-tent') }),
      line('Tent poles', maker(310), { brand: 'Nordal', model: 'Owl 1', bag: 'Frame bag' }),
      line('Quilt', scale(640), { brand: 'Goosewell', model: 'Feather 5', bag: 'Saddle bag' }),
      line('Sleeping mat', scale(430), { brand: 'Goosewell', bag: 'Handlebar roll' }),
      line('Pillow', null, { bag: 'Handlebar roll' }),
    ]],
    ['Coffee and food', [
      line('Stove', scale(75), { brand: 'Emberly', model: 'Spark', bag: 'Fork bag, left', officialLink: 'https://emberly.example.com/spark', picture: picture('gear-stove') }),
      line('Pot', scale(132), { brand: 'Emberly', bag: 'Fork bag, left' }),
      line('Cup', scale(45), { bag: 'Fork bag, left', quantity: 2 }),
      line('Coffee and sugar', null, { bag: 'Fork bag, left' }),
    ]],
    ['Clothes', [
      line('Rain jacket', scale(198), { brand: 'Larkspur', model: 'Drizzle', bag: 'Fork bag, right', about: 'Packs as small as an apple.' }),
      line('Night clothes', null, { bag: 'Fork bag, right' }),
      line('Riding clothes', null, { isWorn: true }),
      line('Helmet', scale(310), { brand: 'Larkspur', isWorn: true }),
    ]],
    ['Tools and repair', [
      line('Multi-tool', scale(164), { brand: 'Cogsworth', model: 'Twelve', bag: 'Under the seat' }),
      line('Spare tubes', scale(104), { quantity: 2, bag: 'Under the seat' }),
      line('Pump', maker(96), { brand: 'Cogsworth', bag: 'Frame bag' }),
    ]],
    ['The bike', [line('Heron', maker(9800), { brand: 'Cogsworth', model: 'Gravel 3', isWorn: true, kitSlug: 'the-heron', picture: picture('gear-heron') })]],
  ], [['Handlebar roll', 9], ['Frame bag', 2.5], ['Fork bag, left', 5], ['Fork bag, right', 5], ['Saddle bag', 12], ['Under the seat', null]], {
    photos: [photo('gear-right', 'From the right', right, bike(right, false)), photo('gear-left', 'From the left', left, bike(left, true))],
  });

  const inPack = outlined(IN_PACK);
  const hike = kit('a-day-on-foot', 'A day on foot', 'Light, and warm enough for the breaks.', [
    ['Worn', [
      line('Shoes', null, { brand: 'Larkspur', model: 'Meadow', isWorn: true, variant: 'Summer' }),
      line('Boots', scale(1180), { brand: 'Larkspur', model: 'Ridge', isWorn: true, variant: 'Winter' }),
      line('Poles', maker(235), { brand: 'Nordal', isWorn: true, quantity: 2 }),
    ]],
    ['Carried', [
      line('Backpack', scale(890), { brand: 'Pufferby', model: 'Day 22' }),
      line('Water', scale(1000), { bag: 'Side pocket' }),
      line('Sun hat', scale(62), { bag: 'Lid', variant: 'Summer' }),
      line('Hat and gloves', scale(140), { bag: 'Lid', variant: 'Winter' }),
      line('Down jacket', maker(280), { brand: 'Goosewell', model: 'Little Goose', bag: 'Main compartment', variant: 'Winter', picture: picture('gear-goose') }),
      line('Thermos', null, { bag: 'Main compartment', variant: 'Winter' }),
      line('Stamp book', scale(95), { bag: 'Lid', about: 'Never without it.' }),
    ]],
  ], [['Lid', 2], ['Main compartment', 18], ['Side pocket', null]], { variants: ['Summer', 'Winter'], photos: [photo('gear-pack', null, inPack, pack(inPack))] });

  const heron = kit('the-heron', 'The Heron', 'For gravel, and for everything further than a day.', [
    ['Wheels', [line('Tires', maker(980), { brand: 'Cogsworth', model: 'Pebble 45', quantity: 2, about: 'Quiet on the road.' }), line('Wheels', null, { brand: 'Cogsworth' })]],
    ['Seat and bars', [line('Saddle', scale(265), { brand: 'Pufferby', officialLink: 'https://pufferby.example.com/saddle' })]],
  ], [], {
    describes: { name: 'Heron', brand: 'Cogsworth', model: 'Gravel 3', weight: maker(9800), about: 'It goes where I look.', officialLink: 'https://cogsworth.example.com/gravel-3', picture: picture('gear-heron'), packedIn: [{ slug: 'weekend-by-bike', name: 'Weekend by bike' }] },
    facts: [{ name: 'Frame', value: 'Steel' }, { name: 'Gears', value: '1x12' }, { name: 'Tires', value: '45 mm' }],
    sums: [{ variant: null, carriedGrams: 9800, wornGrams: 0, carriedNotWeighed: 0, wornNotWeighed: 0 }],
  });
  drawings.set(pictureName('gear-heron'), bike([], false));

  return { kits: [hike, weekend, heron], drawings, /** Addresses kits had before. */ moved: { 'two-nights-by-bike': 'weekend-by-bike' } as Record<string, string> };
}
