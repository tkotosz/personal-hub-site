import type { Adventure, Answers, Area } from '../../shared/answers.ts';
import { colorsOf, LAKES } from '../../shared/colors.ts';
import { isRidden, listIn, riddenOf, times } from '../../shared/lakes.ts';
import { adventurePath, LAKES_PATH } from '../../shared/pages.ts';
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
  return adventures.map((a) => ({ id: a.slug, name: a.name, note: noteOf(a), from: a.from, color: colors.get(a.slug)!, done: a.done.map(decoded), ahead: a.ahead.map(decoded) }));
}

/**
 * The lakes as one adventure: a line around those ridden around, a dashed one around the others. Without the list it is each lake with a
 * page. `id` is the address it leads to, which no adventure has as its own.
 */
export function lakesOnMap(answer: Answers['lakes'] | undefined): MapAdventure[] {
  const list = listIn(answer);
  const waysOf = (lakes: { way: string[] }[]) => lakes.flatMap((l) => l.way).map(decoded);
  const all: MapAdventure[] = list === null
    ? (answer?.publicLakePages ?? []).map((p) => ({ id: adventurePath(p.slug), name: p.name, note: times(p.sums.count), from: p.sums.firstFrom, color: LAKES, done: waysOf([p]), ahead: [], isUnder: true }))
    : [{
        id: LAKES_PATH, name: list.title, note: riddenOf(list), from: list.lakes.flatMap((l) => l.sums.firstFrom ?? []).sort()[0] ?? null, color: LAKES,
        done: waysOf(list.lakes.filter(isRidden)), ahead: waysOf(list.lakes.filter((l) => !isRidden(l))), isUnder: true,
      }];
  return all.filter((a) => a.done.length + a.ahead.length > 0);
}

export const shapesOf = (areas: Area[]): Shape[] => areas.map(({ name, strength, shape }) => ({ name, strength, rings: shape.map(decoded4) }));
