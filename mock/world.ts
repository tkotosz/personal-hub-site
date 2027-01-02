import { createHash } from 'node:crypto';

/** What the invented world of the mock is drawn with. Its places exist nowhere. */
export type Place = [latitude: number, longitude: number];

/** As the services encode a line: Google's encoded polyline format, latitude first. */
export function encoded(line: Place[], decimals: 4 | 5 = 5): string {
  const unit = 10 ** decimals;
  let [text, before] = ['', [0, 0]];
  for (const place of line) {
    const now = place.map((n) => Math.round(n * unit));
    for (const i of [0, 1]) {
      const step = now[i] - before[i];
      let value = step < 0 ? ~(step << 1) : step << 1;
      while (value >= 32) {
        text += String.fromCharCode((32 | (value & 31)) + 63);
        value >>= 5;
      }
      text += String.fromCharCode(value + 63);
    }
    before = now;
  }
  return text;
}

/** A way from one place to another that wanders a bit. */
export function way([a, b]: Place, [c, d]: Place, points = 120, sway = 0.025): Place[] {
  return Array.from({ length: points + 1 }, (_, i) => {
    const share = i / points;
    const aside = sway * Math.sin(Math.PI * share) * (Math.sin(share * 9) + 0.4 * Math.sin(share * 31));
    return [a + (c - a) * share - aside * Math.sign(d - b || 1), b + (d - b) * share + aside];
  });
}

/** The place on a line after this share of its length. */
export function placeOn(line: Place[], share: number): Place {
  const steps = line.slice(1).map((b, i) => Math.hypot(b[0] - line[i][0], (b[1] - line[i][1]) * Math.cos((b[0] * Math.PI) / 180)));
  let left = share * steps.reduce((sum, step) => sum + step, 0);
  for (const [i, step] of steps.entries()) {
    if (left <= step) return [line[i][0] + ((line[i + 1][0] - line[i][0]) * left) / step, line[i][1] + ((line[i + 1][1] - line[i][1]) * left) / step];
    left -= step;
  }
  return line.at(-1)!;
}

export const heights = (from: number, to: number, top: number, points: number): number[] =>
  Array.from({ length: points }, (_, i) => {
    const share = i / (points - 1);
    return Math.max(0, Math.round(from + (to - from) * share + top * Math.sin(Math.PI * share) ** 2 + 20 * Math.sin(share * 40)));
  });

/** A rectangle with wavy sides. */
export function block(south: number, west: number, north: number, east: number): Place[] {
  const sway = Math.min(north - south, east - west) * 0.08;
  const side = (from: Place, to: Place) => Array.from({ length: 12 }, (_, i): Place => {
    const aside = sway * Math.sin(i * 1.7) * Math.sin((Math.PI * i) / 12);
    return [from[0] + ((to[0] - from[0]) * i) / 12 + aside, from[1] + ((to[1] - from[1]) * i) / 12 + aside];
  });
  const corners: Place[] = [[south, west], [south, east], [north, east], [north, west]];
  return [...corners.flatMap((corner, i) => side(corner, corners[(i + 1) % 4])), corners[0]];
}

/** The address of a made-up picture. */
export const pictureName = (name: string): string => createHash('sha256').update(name).digest('hex').slice(0, 32);

/** Hills in the evening, other ones for each name. */
export function pictureSvg(name: string, width: number, height: number): string {
  const seed = Number.parseInt(name.slice(0, 6), 16);
  const hue = seed % 360;
  const hill = (i: number) => {
    const points = Array.from({ length: 9 }, (_, x) => `L${(x / 8) * width} ${height * (0.45 + i * 0.17) + Math.sin(x * 1.3 + seed + i * 2) * height * 0.07}`);
    return `<path d="M0 ${height}${points.join('')}L${width} ${height}Z" fill="hsl(${(hue + i * 14) % 360} 34% ${40 - i * 11}%)"/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="hsl(${(hue + 190) % 360} 48% 68%)"/>${[0, 1, 2].map(hill).join('')}</svg>`;
}
