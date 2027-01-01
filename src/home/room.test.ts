import { expect, test } from 'vitest';
import { roomAround } from './room.ts';

/** How far a name on the map may go: a little beyond the room. */
const reach = 32;

test('no name on the map has a place over the intro, however large the window', () => {
  for (const width of [320, 390, 820, 1024, 1440, 1920, 2560, 3840]) for (const height of [560, 640, 804, 984, 1344, 2000]) for (const tall of [120, 165, 240]) {
    const edge = Math.max(20, (width - 1180) / 2);
    const intro = { top: height - 44 - tall, right: edge + Math.min(540, width - 2 * edge) };
    const room = roomAround(intro, width, height);
    const isAbove = height - room.bottom + reach < intro.top;
    const isBeside = room.left - reach > intro.right;
    expect(isAbove || isBeside, `${width} x ${height}, ${tall}`).toBe(true);
  }
});
