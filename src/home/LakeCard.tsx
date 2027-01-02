import { useMemo, type CSSProperties } from 'react';
import type { LakePageListed, LapSums } from '../../shared/answers.ts';
import { adventurePath } from '../../shared/pages.ts';
import { count, kilometers } from '../../shared/words.ts';
import { drawnLake, hoursMinutes, LakeDrawing } from '../kit.ts';
import { Link } from '../router.tsx';
import { lightProps, type CardLight } from './light.ts';

/** A lake ridden around again and again: the water, the way around it, and what all laps add up to. */
export function LakeCard({ lake, color, isLit, onLight }: { lake: LakePageListed } & CardLight) {
  const { width, height } = useMemo(() => drawnLake(lake), [lake]);
  return (
    <section>
      <article className={isLit ? 'around is-lit' : 'around'} style={{ '--c': color, '--wide-km': width || 1, '--high': height || 1 } as CSSProperties} {...lightProps({ onLight })}>
        <div className="around-drawing"><LakeDrawing lake={lake} color={color} perKilometer="var(--km)" /></div>
        <div>
          <h2><Link className="whole" href={adventurePath(lake.slug)}>{lake.name}</Link></h2>
          {lake.text !== null && <p>{lake.text}</p>}
          <dl className="num">{numbersOf(lake.sums).map(([number, what]) => <div key={what}><dt>{what}</dt><dd>{number}</dd></div>)}</dl>
        </div>
      </article>
    </section>
  );
}

/** A single lap is told as what it was. The time of one that was a part of a longer ride is only about. */
function numbersOf({ count: laps, fastestSeconds, distanceMeters, durationSeconds, elevationGainMeters, rideMeters }: LapSums): [number: string, what: string][] {
  if (laps === 1) {
    const up: [string, string][] = elevationGainMeters === null ? [] : [[`${count(elevationGainMeters)} m`, 'up']];
    return [[`${rideMeters === null ? '' : '~'}${hoursMinutes(durationSeconds)}`, 'on the way'], [kilometers(distanceMeters), 'around'], ...up];
  }
  const fastest: [string, string][] = fastestSeconds === null ? [] : [[hoursMinutes(fastestSeconds), 'fastest lap']];
  return [[count(laps), 'times around'], ...fastest, [kilometers(distanceMeters), 'in total'], [`${count(durationSeconds / 3600)} hours`, 'total time']];
}
