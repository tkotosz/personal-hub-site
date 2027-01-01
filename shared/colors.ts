import type { Adventure } from './answers.ts';

/** Bright on the dark ground, and beside each other as different as they get. */
const COLORS = ['#4aa8ff', '#fb923c', '#f06cb0', '#9fc63a', '#a48bff', '#2bbfae', '#e3c02f', '#ff7a6b'];

/** A color for each adventure, given in the order they began: a new one changes none of the others. On the maps, the cards and its own page. */
export function colorsOf(adventures: Adventure[]): Map<string, string> {
  const began = (a: Adventure) => a.from ?? '9999';
  const inOrder = [...adventures].sort((a, b) => (began(a) + a.slug < began(b) + b.slug ? -1 : 1));
  return new Map(inOrder.map((a, i) => [a.slug, COLORS[i % COLORS.length]]));
}
