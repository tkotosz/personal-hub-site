import { colorsOf } from '../../shared/colors.ts';
import type { Adventure, Area } from '../../shared/answers.ts';
import { percent } from '../../shared/words.ts';
import { decoded, decoded4 } from '../kit.ts';
import type { MapAdventure, Shape } from './types.ts';

/** What the map says behind a name. */
export function noteOf(a: Adventure): string {
  if (a.state === 'PLANNED') return 'ahead';
  if (a.trail !== null && a.state !== 'FINISHED') return percent(a.doneMeters, a.distanceMeters);
  return a.state === 'ONGOING' ? 'under way' : (a.to ?? a.from ?? '').slice(0, 4);
}

export function onMap(adventures: Adventure[]): MapAdventure[] {
  const colors = colorsOf(adventures);
  return adventures.map((a) => ({ id: a.slug, name: a.name, note: noteOf(a), color: colors.get(a.slug)!, done: a.done.map(decoded), ahead: a.ahead.map(decoded) }));
}

export const shapesOf = (areas: Area[]): Shape[] => areas.map(({ name, strength, shape }) => ({ name, strength, rings: shape.map(decoded4) }));
