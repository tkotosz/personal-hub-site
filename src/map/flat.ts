import type { Coordinate, Room } from './types.ts';

/** The flat world of the plain map and of the small drawings: Mercator, a degree of longitude is 1, y goes down. */
export type Flat = [x: number, y: number];
export const flat = ([longitude, latitude]: Coordinate): Flat => [longitude, -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (Math.min(85, Math.max(-85, latitude)) * Math.PI) / 360))];

export type Box = { left: number; top: number; right: number; bottom: number };
/** Null for no points at all. */
export function boxOf(lines: Coordinate[][]): Box | null {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const line of lines) {
    for (const point of line) {
      const [x, y] = flat(point);
      box.left = Math.min(box.left, x);
      box.right = Math.max(box.right, x);
      box.top = Math.min(box.top, y);
      box.bottom = Math.max(box.bottom, y);
    }
  }
  return box.left === Infinity ? null : box;
}

export const pathOf = (lines: Coordinate[][], isClosed = false): string =>
  lines.filter((line) => line.length > 0).map((line) => `M${line.map((p) => flat(p).map((n) => n.toFixed(4)).join(' ')).join('L')}${isClosed ? 'Z' : ''}`).join('');

/** How the flat world lies in a window: times `scale`, then moved. */
export type Place = { scale: number; x: number; y: number };
/** A single place is not drawn larger than this: about 5 kilometers across. */
const SMALLEST = 0.05;

/** The box as large as it fits beside what lies over the map, in the middle of the space left. */
export function fitted(box: Box, width: number, height: number, room: Room): Place {
  const [w, h] = [Math.max(1, width - room.left - room.right), Math.max(1, height - room.top - room.bottom)];
  const scale = Math.min(w / Math.max(SMALLEST, box.right - box.left), h / Math.max(SMALLEST, box.bottom - box.top));
  return { scale, x: room.left + w / 2 - ((box.left + box.right) / 2) * scale, y: room.top + h / 2 - ((box.top + box.bottom) / 2) * scale };
}
