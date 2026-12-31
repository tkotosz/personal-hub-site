import { useMemo, type ReactNode } from 'react';
import type { Trip, TripDay } from '../../shared/answers.ts';
import { count, counted, dayText, decoded, hoursMinutes, kilometers, spanOf } from '../kit.ts';
import { SiteMap } from '../map/SiteMap.tsx';
import { Facts, Firsts, Photos, still } from './parts.tsx';
import type { Pictures } from './pictures.ts';

/** A plain stand-in for the kit's view of a trip, with the same props. `tools` is what only the owner has: never here. */
export default function TripView({ trip, pictures, bar }: { trip: Trip; pictures: Pictures; bar: ReactNode; tools: null }) {
  const adventures = useMemo(() => {
    const done = trip.days.flatMap((d) => d.activities.flatMap((a) => a.route.map((l) => decoded(l))));
    return [{ id: trip.slug, name: '', note: '', color: '#fb923c', done, ahead: [] }];
  }, [trip]);
  return (
    <>
      {bar}
      <main className="adventure" id="content">
        <h1>{trip.name}</h1>
        <p className="when">{trip.to === null ? `On the way since ${dayText(trip.from)}` : spanOf(trip.from, trip.to)}</p>
        {trip.text !== null && <p className="story">{trip.text}</p>}
        <Facts
          facts={[
            [trip.days.length === 1 ? 'day' : 'days', count(trip.days.length)],
            ['distance', kilometers(trip.distanceMeters)],
            ['climb', `${count(trip.elevationGainMeters)} m`],
            ...(trip.newTownCount > 0 ? [[trip.newTownCount === 1 ? 'new town' : 'new towns', count(trip.newTownCount)] as [string, string]] : []),
            ...(trip.newSummitCount > 0 ? [[trip.newSummitCount === 1 ? 'new summit' : 'new summits', count(trip.newSummitCount)] as [string, string]] : []),
          ]}
        />
        <div className="adventure-map"><SiteMap label="Map of the trip" adventures={adventures} {...still} /></div>
        {trip.days.map((d) => <Day key={d.number} day={d} pictures={pictures} />)}
      </main>
    </>
  );
}

function Day({ day: d, pictures }: { day: TripDay; pictures: Pictures }) {
  return (
    <section className="chapter">
      <h2>Day {d.number}{d.title !== null && `: ${d.title}`}</h2>
      <p className="when">{[dayText(d.day), ...(d.weather === null ? [] : [`${Math.round(d.weather.temperatureCelsius)}°, ${d.weather.sky.toLowerCase().replaceAll('_', ' ')}`])].join(' · ')}</p>
      {d.note !== null && <p className="story">{d.note}</p>}
      {d.activities.length > 0 && <Facts facts={[['distance', kilometers(d.distanceMeters)], ['time', hoursMinutes(d.durationSeconds)], ['climb', `${count(d.elevationGainMeters)} m`]]} />}
      {d.activities.length > 1 && <p>{counted(d.activities.length, 'activity', 'activities')}: {d.activities.map((a) => a.name).join(', ')}</p>}
      <Firsts towns={d.towns} summits={d.summits} />
      <Photos photos={d.photos} pictures={pictures} />
    </section>
  );
}
