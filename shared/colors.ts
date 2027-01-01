import type { Adventure } from './answers.ts';

/** Bright on the dark ground, and beside each other as different as they get. */
const COLORS = ['#4aa8ff', '#fb923c', '#f06cb0', '#9fc63a', '#a48bff', '#2bbfae', '#e3c02f', '#ff7a6b'];

/** In the order they began, those that did not last. */
export function asTheyBegan(adventures: Adventure[]): Adventure[] {
  const began = (a: Adventure) => a.from ?? '9999';
  return [...adventures].sort((a, b) => (began(a) + a.slug < began(b) + b.slug ? -1 : 1));
}

/** A color for each adventure, given in the order they began: a new one changes none of the others. On the maps, the cards and its own page. */
export function colorsOf(adventures: Adventure[]): Map<string, string> {
  return new Map(asTheyBegan(adventures).map((a, i) => [a.slug, COLORS[i % COLORS.length]]));
}
