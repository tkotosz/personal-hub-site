import type { Room } from '../map/types.ts';

/** Where the name and the intro lie on the map, in pixels from its left and its top. */
export type Intro = { top: number; right: number };

/** The map puts names up to 32 pixels beyond its room; these keep 8 more from the intro. */
const APART = 40;

/**
 * What the home page's map keeps free. The name and the intro lie in its lower left corner: what it shows stays above them, or beside
 * them where a wide window is too low for that. So no name on the map is ever over them.
 */
export function roomAround({ top, right }: Intro, width: number, height: number): Room {
  const below = height - top + APART;
  if (width < 820) return { top: Math.min(114, height * 0.3), right: 26, bottom: Math.max(Math.min(300, height * 0.5), below), left: 26 };
  const isLow = below > height * 0.45;
  const bottom = Math.min(230, height * 0.3);
  return { top: Math.min(120, height * 0.3), right: Math.max(60, (width - 1180) / 2), bottom: isLow ? bottom : Math.max(bottom, below), left: isLow ? right + APART : Math.min(width * 0.4, 620) };
}
