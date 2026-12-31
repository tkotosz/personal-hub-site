import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import type { Area, Peak } from '../../shared/answers.ts';
import { adventurePath, partsOf } from '../../shared/pages.ts';
import { useAsked } from '../api.ts';
import { count } from '../kit.ts';
import { shapesOf } from '../map/adventures.ts';
import { SiteMap } from '../map/SiteMap.tsx';
import type { Focus, Room } from '../map/types.ts';
import { Menu } from '../Menu.tsx';
import { Problem } from '../Problem.tsx';
import { Link, navigate, useAddress, useTitle } from '../router.tsx';
import { useMapData } from '../useMapData.ts';
import { NotFound } from './plain.tsx';

/** The list lies beside the map, on a phone over its lower part. */
const room = (width: number, height: number): Room =>
  width >= 820 ? { top: 90, right: 60, bottom: 60, left: 460 } : { top: 80, right: 30, bottom: height * 0.45 + 30, left: 30 };

const VIEWS = { adventures: 'Adventures', places: 'Places', summits: 'Summits' };
type View = keyof typeof VIEWS;

/** The map to explore, with a list of what is on it. The view is in the address: the numbers on the home page lead to one. */
export function MapPage() {
  const { path, search } = useAddress();
  const askedAdventures = useAsked('adventures');
  const adventures = askedAdventures.data?.publicAdventures;
  const askedNumbers = useAsked('numbers');
  const numbers = askedNumbers.data?.publicPlaces;
  const parts = partsOf(adventures, numbers);
  const map = useMapData(adventures, numbers);
  const [lit, setLit] = useState<string | null>(null);
  const [focus, setFocus] = useState<Focus | null>(null);
  const [isTall, setIsTall] = useState(false);

  const views = (Object.keys(VIEWS) as View[]).filter((v) => (v === 'adventures' ? parts.adventures : v === 'places' ? (numbers ?? null) !== null : (numbers?.summitCount ?? 0) > 0));
  const view = views.find((v) => v === search.get('view')) ?? views[0];
  // closer in there is more to load: only for who looks at it
  const closer = useAsked(view === 'places' || view === 'summits' ? 'places' : null);
  const places = closer.data?.publicPlaces ?? null;
  const [regions, towns] = useMemo(() => [shapesOf(places?.regions ?? []), shapesOf(places?.towns ?? [])], [places]);
  const summits = useMemo(() => (places?.summits ?? []).map((s) => ({ name: s.name, at: [s.longitude, s.latitude] as [number, number] })), [places]);
  const countries = useAsked(view === 'places' ? 'countries' : null).data?.publicPlaces?.countries ?? [];

  const isMissing = !parts.map && askedAdventures.state === 'here' && askedNumbers.state === 'here';
  useTitle(isMissing ? 'Not found' : 'Map');

  if (isMissing) return <NotFound parts={parts} path={path} />;
  const problem = [askedAdventures, askedNumbers, closer].find((a) => a.state === 'failed');
  const go = (key: string, name: string, points: () => Focus['points']) => setFocus((now) => (now?.key === key ? null : { key, name, points: points() }));
  const areas = (level: string, list: Area[], isOpen: boolean) => (
    <Level title={level} number={list.length} isOpen={isOpen}>
      {list.map((area, i) => (
        <PlaceButton key={i} isChosen={focus?.key === `${level} ${i}`} onChoose={() => go(`${level} ${i}`, area.name, () => shapesOf([area])[0].rings.flat())}>{area.name}</PlaceButton>
      ))}
    </Level>
  );

  return (
    <div className="map-page">
      <SiteMap label="Map" {...map} {...(view === 'places' ? { regions, towns } : view === 'summits' ? { summits } : {})} focus={focus} room={room}
        lit={lit} onLight={setLit} hrefOf={adventurePath} onOpen={(slug) => navigate(adventurePath(slug))} />
      <Menu parts={parts} path={path} />
      <main className={isTall ? 'map-list is-tall' : 'map-list'} id="content">
        <button type="button" className="map-handle" aria-expanded={isTall} onClick={() => setIsTall(!isTall)}>{isTall ? 'Show the map' : 'Show more of the list'}</button>
        <h1>Map</h1>
        {views.length > 1 && (
          <nav className="map-views" aria-label="What the list shows">
            {views.map((v) => <Link key={v} isInPlace href={v === views[0] ? '/map' : `/map?view=${v}`} aria-current={v === view ? 'true' : undefined} onClick={() => setFocus(null)}>{VIEWS[v]}</Link>)}
          </nav>
        )}
        {problem?.state === 'failed' && <Problem text="Not everything could be loaded." retry={problem.retry} />}
        {view === 'adventures' && (
          <ul className="map-adventures">
            {map.adventures.map((a) => (
              <li key={a.id} style={{ '--c': a.color } as CSSProperties} onPointerEnter={() => setLit(a.id)} onPointerLeave={() => setLit(null)}>
                <Link href={adventurePath(a.id)} onFocus={() => setLit(a.id)} onBlur={() => setLit(null)}>{a.name} <small>{a.note}</small></Link>
              </li>
            ))}
          </ul>
        )}
        {view === 'places' && (
          <>
            {areas('Countries', countries, true)}
            {areas('Regions', places?.regions ?? [], false)}
            {areas('Towns', places?.towns ?? [], false)}
          </>
        )}
        {view === 'summits' && (
          <ul className="map-places">
            {(places?.summits ?? []).map((s, i) => (
              <PlaceButton key={i} isChosen={focus?.key === `summit ${i}`} onChoose={() => go(`summit ${i}`, s.name, () => [[s.longitude, s.latitude]])}>{s.name} <small>{aboutSummit(s)}</small></PlaceButton>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

const aboutSummit = (s: Peak): string => [...(s.isPass ? ['pass'] : []), ...(s.elevationMeters === null ? [] : [`${count(s.elevationMeters)} m`])].join(', ');

function Level({ title, number, isOpen, children }: { title: string; number: number; isOpen: boolean; children: ReactNode }) {
  if (number === 0) return null;
  return (
    <details open={isOpen}>
      <summary>{title} <small className="num">{count(number)}</small></summary>
      <ul className="map-places">{children}</ul>
    </details>
  );
}

const PlaceButton = ({ isChosen, onChoose, children }: { isChosen: boolean; onChoose: () => void; children: ReactNode }) => (
  <li><button type="button" aria-pressed={isChosen} onClick={onChoose}>{children}</button></li>
);
