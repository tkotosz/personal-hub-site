import type { Coordinate } from './types.ts';

/** A line in Google's encoded polyline format. Routes have 5 decimals, places and the faint ways 4. */
export function decoded(text: string, decimals: 4 | 5 = 5): Coordinate[] {
  const unit = 10 ** decimals;
  const line: Coordinate[] = [];
  let [at, latitude, longitude] = [0, 0, 0];
  const next = (): number => {
    let [value, shift, byte] = [0, 0, 0];
    do {
      byte = text.charCodeAt(at++) - 63;
      value |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32 && at < text.length);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (at < text.length) {
    latitude += next();
    longitude += next();
    line.push([longitude / unit, latitude / unit]);
  }
  return line;
}
