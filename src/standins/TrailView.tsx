import { useMemo, type ReactNode } from 'react';
import type { Trail, TrailStage } from '../../shared/answers.ts';
import { count, counted, dayText, decoded, hoursMinutes, kilometers, percentDone, sportName } from '../kit.ts';
import { SiteMap } from '../map/SiteMap.tsx';
import type { Coordinate } from '../map/types.ts';
import { Facts, Firsts, Photos, still } from './parts.tsx';
import type { Pictures } from './pictures.ts';

/** The points of a stage between two done parts are ahead. */
function parted(stage: TrailStage): { done: Coordinate[][]; ahead: Coordinate[][] } {
  const line = decoded(stage.route);
  const done = stage.doneParts.map(({ from, to }) => line.slice(from, to + 1));
  const edges = [0, ...stage.doneParts.flatMap(({ from, to }) => [from, to]), line.length - 1];
  const ahead: Coordinate[][] = [];
  for (let i = 0; i + 1 < edges.length; i += 2) if (edges[i + 1] > edges[i]) ahead.push(line.slice(edges[i], edges[i + 1] + 1));
  return { done, ahead };
}

/** A plain stand-in for the kit's view of a trail, with the same props. `tools` is what only the owner has: never here. */
export default function TrailView({ trail, pictures, bar }: { trail: Trail; pictures: Pictures; bar: ReactNode; tools: null }) {
  const adventures = useMemo(() => {
    const stages = trail.stages.map(parted);
    return [{ id: trail.slug, name: '', note: '', color: '#4aa8ff', done: stages.flatMap((s) => s.done), ahead: stages.flatMap((s) => s.ahead) }];
  }, [trail]);
  const passed = trail.stamps.filter((s) => s.passedOn !== null).length;
  return (
    <>
      {bar}
      <main className="adventure" id="content">
        <h1>{trail.name}</h1>
        <p className="when">{trail.kind === 'TRAIL_ON_FOOT' ? 'On foot' : 'By bike'}, {counted(trail.stages.length, 'stage', 'stages')}</p>
        {trail.text !== null && <p className="story">{trail.text}</p>}
        <Facts
          facts={[
            ['done', `${percentDone(trail.doneMeters, trail.distanceMeters)}%`],
            ['on the trail', `${count(trail.doneMeters / 1000)} of ${kilometers(trail.officialMeters ?? trail.distanceMeters)}`],
            ...(trail.stamps.length > 0 ? [['stamping points passed', `${count(passed)} of ${count(trail.stamps.length)}`] as [string, string]] : []),
          ]}
        />
        <div className="adventure-map"><SiteMap label="Map of the trail" adventures={adventures} {...still} /></div>
        <section className="chapter">
          <h2>Stages</h2>
          <ol className="stages num">
            {trail.stages.map((s) => (
              <li key={s.number}>
                <span>{s.number}</span><span>{s.name}</span><span>{kilometers(s.distanceMeters)}, {count(s.climbMeters)} m up</span><span>{s.isDone ? 'done' : s.doneParts.length > 0 ? 'begun' : 'ahead'}</span>
              </li>
            ))}
          </ol>
        </section>
        {trail.outings.map((o) => (
          <section key={o.number} className="chapter">
            <h2>{o.name}</h2>
            <p className="when">{dayText(o.day)} · {sportName(o.sport)}{o.stages.length > 0 && ` · ${o.stages.length === 1 ? 'stage' : 'stages'} ${o.stages.join(', ')}`}</p>
            {o.note !== null && <p className="story">{o.note}</p>}
            <Facts
              facts={[
                ['distance', kilometers(o.distanceMeters)], ['time', hoursMinutes(o.durationSeconds)],
                ...(o.elevationGainMeters === null ? [] : [['climb', `${count(o.elevationGainMeters)} m`] as [string, string]]),
              ]}
            />
            <Firsts towns={o.towns} summits={o.summits} />
            <Photos photos={o.photos.map((p) => p.photo)} pictures={pictures} />
          </section>
        ))}
      </main>
    </>
  );
}
