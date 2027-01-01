import type { Coordinate, Focus, MapProps } from './types.ts';

/** What the map shows when nothing is looked at: the adventures are what it is about; without any, everything there is. */
export function wholeOf({ adventures, countries = [], routes = [] }: Pick<MapProps, 'adventures' | 'countries' | 'routes'>): Focus {
  const lines: Coordinate[][] = adventures.length > 0 ? adventures.flatMap((a) => [...a.done, ...a.ahead]) : [...countries.flatMap((c) => c.rings), ...routes];
  return { key: `all ${adventures.length > 0} ${lines.length}`, name: '', points: lines.flat() };
}
