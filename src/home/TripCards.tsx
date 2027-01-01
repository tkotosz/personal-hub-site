import { useMemo, type CSSProperties } from 'react';
import { adventurePath } from '../../shared/pages.ts';
import type { Adventure } from '../../shared/answers.ts';
import { count, counted, kilometers, spanOf } from '../../shared/words.ts';
import { decoded } from '../kit.ts';
import { boxOf, pathOf } from '../map/flat.ts';
import { Photo } from '../Photo.tsx';
import { Link } from '../router.tsx';
import { lightProps, type CardLight } from './light.ts';
import { climbOf } from './strip.ts';

/** Its first day is its last. A trip under way may have one day so far, and is none. */
const isOneDay = (a: Adventure): boolean => a.kind === 'TRIP' && a.from !== null && a.from === a.to;

/** `3 days, 142 km, 1 200 m up`; of one day, whose date is above, only what it was. */
const factsOf = (a: Adventure): string => {
  const days = isOneDay(a) ? [] : [counted(a.dayCount, 'day', 'days')];
  return [...days, kilometers(a.doneMeters), ...(a.elevationGainMeters > 0 ? [`${count(a.elevationGainMeters)} m up`] : [])].join(', ');
};

/** Where it went, alone: north is up, as large as its box. */
function Way({ lines }: { lines: string[] }) {
  const drawing = useMemo(() => {
    const decodedLines = lines.map(decoded);
    const box = boxOf(decodedLines);
    return box === null ? null : { d: pathOf(decodedLines), box: `${box.left} ${box.top} ${Math.max(0.001, box.right - box.left)} ${Math.max(0.001, box.bottom - box.top)}` };
  }, [lines]);
  return drawing === null ? null : <svg className="way" viewBox={drawing.box} preserveAspectRatio="xMinYMax meet" aria-hidden="true"><path d={drawing.d} /></svg>;
}

/** A day's way up and down, from one edge of the picture to the other. */
const Climb = ({ shape, line }: { shape: string; line: string }) => (
  <svg className="climb" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path className="climb-ground" d={shape} /><path className="climb-line" d={line} /></svg>
);

/** A finished adventure, by its cover. One of a single day has its climb over it in place of its way. */
export function Cover({ adventure: a, color, isLit, onLight }: { adventure: Adventure } & CardLight) {
  const climb = useMemo(() => climbOf(a.heights), [a.heights]);
  return (
    <li className={isLit ? 'cover is-lit' : 'cover'} style={{ '--c': color } as CSSProperties} {...lightProps({ onLight })}>
      <figure>
        {a.cover !== null && <Photo picture={a.cover} sizes="(max-width: 819px) 76vw, 380px" />}
        {climb === null ? <Way lines={a.done} /> : <Climb {...climb} />}
      </figure>
      <h3><Link className="whole" href={adventurePath(a.slug)}>{a.name}</Link></h3>
      {a.from !== null && <p className="num">{spanOf(a.from, a.to ?? a.from)}</p>}
      <p className="num">{factsOf(a)}</p>
    </li>
  );
}

/** A trip that still goes on: what is known of it so far. `isFirst`: it looks in below the map, so its cover is not waited with. */
export function UnderWay({ adventure: a, isFirst, color, isLit, onLight }: { adventure: Adventure; isFirst: boolean } & CardLight) {
  return (
    <article className={isLit ? 'under-way is-lit' : 'under-way'} style={{ '--c': color } as CSSProperties} {...lightProps({ onLight })}>
      <figure>
        {a.cover !== null && <Photo picture={a.cover} sizes="(max-width: 819px) 92vw, 590px" isFirst={isFirst} />}
        <Way lines={a.done} />
      </figure>
      <div>
        {a.from !== null && <p className="when">On the way since {spanOf(a.from, a.from)}</p>}
        <h3><Link className="whole" href={adventurePath(a.slug)}>{a.name}</Link></h3>
        {a.text !== null && <p>{a.text.split('\n')[0]}</p>}
        <p className="num">{factsOf(a)} so far</p>
      </div>
    </article>
  );
}
