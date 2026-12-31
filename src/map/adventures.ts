import type { Adventure, Area } from '../../shared/answers.ts';
import { decoded, percentDone } from '../kit.ts';
import type { MapAdventure, Shape } from './types.ts';

/** Bright on the dark ground, and beside each other as different as they get. */
const COLORS = ['#4aa8ff', '#fb923c', '#f06cb0', '#9fc63a', '#a48bff', '#2bbfae', '#e3c02f', '#ff7a6b'];

/** A color for each adventure, given in the order they began: a new one changes none of the others. */
export function colorsOf(adventures: Adventure[]): Map<string, string> {
  const began = (a: Adventure) => a.from ?? '9999';
  const inOrder = [...adventures].sort((a, b) => (began(a) + a.slug < began(b) + b.slug ? -1 : 1));
  return new Map(inOrder.map((a, i) => [a.slug, COLORS[i % COLORS.length]]));
}

/** What the map says behind a name. */
export function noteOf(a: Adventure): string {
  if (a.state === 'PLANNED') return 'ahead';
  if (a.trail !== null && a.state !== 'FINISHED') return `${percentDone(a.doneMeters, a.distanceMeters)}%`;
  return a.state === 'ONGOING' ? 'under way' : (a.to ?? a.from ?? '').slice(0, 4);
}

export function onMap(adventures: Adventure[]): MapAdventure[] {
  const colors = colorsOf(adventures);
  return adventures.map((a) => ({ id: a.slug, name: a.name, note: noteOf(a), color: colors.get(a.slug)!, done: a.done.map((l) => decoded(l)), ahead: a.ahead.map((l) => decoded(l)) }));
}

export const shapesOf = (areas: Area[]): Shape[] => areas.map(({ name, strength, shape }) => ({ name, strength, rings: shape.map((ring) => decoded(ring, 4)) }));
