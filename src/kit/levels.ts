import { areasByZoom, polygonsOf, type Area, type AreaLevel, type Areas } from '@tkotosz/adventure-kit/map';
import type { Coordinate, Shape } from '../map/types.ts';

const areasOf = (shapes: Shape[]): Area[] => shapes.map(({ name, strength, rings }, i) => ({ id: String(i), name, strength: strength / 5, polygons: polygonsOf(rings) }));

/**
 * The places as the kit draws them: countries, closer in regions, then towns. As in the hub, a country without a region stays as
 * a whole among the regions of the others: one the owner only marked has none. Its id says there that it is a country.
 */
export function levelsOf(countries: Shape[], regions: Shape[] | undefined, towns: Shape[] | undefined): Partial<Record<AreaLevel, Areas>> {
  const world = areasOf(countries);
  if (regions === undefined || towns === undefined) return { countries: { areas: world } };
  const middles = middlesOf(regions);
  const wholes = world.filter((_, i) => !holdsOne(countries[i], middles)).map((area) => ({ ...area, id: `countries ${area.id}` }));
  return areasByZoom(world, [...wholes, ...areasOf(regions)], areasOf(towns));
}

/** What was tapped: its kind, and its place in the list of that kind. */
export function placeOf<Level extends string>(level: Level, id: string): [Level | 'countries', number] {
  const index = id.replace('countries ', '');
  return [index === id ? level : 'countries', Number(index)];
}

/** Whether one of the smaller areas is in the larger one. */
export const isAnyIn = (area: Shape, smaller: Shape[]): boolean => holdsOne(area, middlesOf(smaller));

const holdsOne = ({ rings }: Shape, points: Coordinate[]): boolean =>
  points.some(([x, y]) => rings.flatMap((ring) => crossings(ring, y)).filter((at) => at > x).length % 2 === 1);

/** A point inside each. One of its border won't do: a neighbor can have the same, and each border was simplified by itself. */
const middlesOf = (shapes: Shape[]): Coordinate[] => shapes.flatMap(({ rings }) => middleOf(rings));

/** The middle of the widest part, halfway up each outline. In a list, as an area can be without an outline. */
function middleOf(rings: Coordinate[][]): Coordinate[] {
  let [widest, found]: [number, Coordinate[]] = [0, []];
  for (const ring of rings) {
    let [south, north] = [Infinity, -Infinity];
    for (const [, y] of ring) [south, north] = [Math.min(south, y), Math.max(north, y)];
    const y = (south + north) / 2;
    const ends = crossings(ring, y).sort((a, b) => a - b);
    for (let i = 1; i < ends.length; i += 2) {
      if (ends[i] - ends[i - 1] > widest) [widest, found] = [ends[i] - ends[i - 1], [[(ends[i] + ends[i - 1]) / 2, y]]];
    }
  }
  return found;
}

/** Where a ring crosses a line from west to east. */
function crossings(ring: Coordinate[], y: number): number[] {
  const found: number[] = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i], ring[j]];
    if (yi > y !== yj > y) found.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
  }
  return found;
}
