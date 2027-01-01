import { useId, type CSSProperties } from 'react';
import { adventurePath } from '../../shared/pages.ts';
import type { Adventure, TrailProgress } from '../../shared/answers.ts';
import { count, kilometers, percent, spanOf } from '../../shared/words.ts';
import { Photo } from '../Photo.tsx';
import { Link } from '../router.tsx';
import { lightProps, type CardLight } from './light.ts';
import { doneRanges, heightsPath } from './strip.ts';
import { useSeen } from './useSeen.ts';

/** A trail that is not finished: its own heights from one edge of the window to the other, filled as far as it is done. */
export function TrailCard({ adventure: a, trail, top, color, isLit, onLight }: { adventure: Adventure; trail: TrailProgress; top: number } & CardLight) {
  const { next, lastOuting, stages, stampCount, passedStampCount } = trail;
  return (
    <article className={isLit ? 'progress is-lit' : 'progress'} style={{ '--c': color } as CSSProperties} {...lightProps({ onLight })}>
      <div className="progress-top">
        <div>
          <h3><Link className="whole" href={adventurePath(a.slug)}>{a.name}</Link></h3>
          {a.text !== null && <p>{a.text.split('\n')[0]}</p>}
        </div>
        <b className="progress-percent num">{percent(a.doneMeters, a.distanceMeters)}</b>
      </div>
      <Strip adventure={a} trail={trail} top={top} />
      <div className="progress-under num">
        <div>
          <b>{count(a.doneMeters / 1000)} of {kilometers(a.distanceMeters)}</b>
          <small>
            {trail.doneStageCount} of {stages.length} stages{stampCount > 0 && `, ${passedStampCount} of ${stampCount} stamping points passed`}
          </small>
        </div>
        {lastOuting !== null && (
          <div className="progress-last">
            {lastOuting.picture !== null && <Photo picture={lastOuting.picture} sizes="84px" />}
            <div><small>Last time, {spanOf(lastOuting.day, lastOuting.day)}</small><b>{lastOuting.name}</b></div>
          </div>
        )}
        {next !== null && (
          <div>
            <small>Next, stage {next.number}</small>
            <b>{next.name}</b>
            <small>{kilometers(next.distanceMeters)}, {count(next.climbMeters)} m up</small>
          </div>
        )}
      </div>
    </article>
  );
}

function Strip({ adventure: a, trail, top }: { adventure: Adventure; trail: TrailProgress; top: number }) {
  const [strip, isSeen] = useSeen<SVGSVGElement>();
  const id = useId();
  // without heights it is a bar
  const shape = heightsPath(trail.heights, top) || 'M0 60H1000V100H0Z';
  return (
    <svg ref={strip} className={isSeen ? 'strip is-seen' : 'strip'} viewBox="0 0 1000 100" preserveAspectRatio="none" role="img"
      aria-label={`Heights along the trail; ${kilometers(a.doneMeters)} of ${kilometers(a.distanceMeters)} are done`}>
      <clipPath id={id}>{doneRanges(trail.stages).map(([from, to]) => <rect key={from} x={from * 1000} y="0" width={(to - from) * 1000} height="100" />)}</clipPath>
      <path className="strip-all" d={shape} />
      <g className="strip-done"><path d={shape} clipPath={`url(#${id})`} /></g>
    </svg>
  );
}
