import { showHubMap, type HubMap } from '@tkotosz/adventure-kit/engine';
import type { Covered, OnMap } from '@tkotosz/adventure-kit/map';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { LiveProps, Room } from '../map/types.ts';
import { wholeOf } from '../map/whole.ts';
import { isAnyIn, levelsOf, placeOf } from './levels.ts';
import './styles.ts';

/** The globe is looked at for a moment before the flight. */
const PAUSE_MS = 900;
/** From where it flies in; the window of a phone is narrower than the globe. */
const globe = (width: number) => ({ center: [12, 38] as [number, number], zoom: width < 820 ? 1 : 1.9 });
/** The kit keeps this much free around what it shows, besides what it is told. */
const EDGE = { top: 56, right: 40, bottom: 40, left: 40 };
/** A single summit with its surroundings. */
const SUMMIT_ZOOM = 12;
/** A little before regions turn into towns (the kit's areasByZoom). */
const REGION_ZOOM = 8.2;

const coveredBy = (room: Room): Covered => {
  const beyond = (side: keyof Room) => Math.max(0, room[side] - EDGE[side]);
  return { top: beyond('top'), right: beyond('right'), bottom: beyond('bottom'), left: beyond('left') };
};

/**
 * The kit's map as the site uses it. It is made once and told of every change. `onReady`: everything it starts with is on it;
 * `onFailed`: it can't be shown here.
 */
export default function LiveMap(props: LiveProps & { onReady: () => void; onFailed: () => void }) {
  const { label, adventures, lit, unlit, hrefOf, countries, regions, towns, summits, routes, about = 'adventures', focus = null, isFixed = false, fliesIn = false } = props;
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<HubMap | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isArrived, setIsArrived] = useState(!fliesIn);
  /** As they are when something happens on the map. */
  const latest = useRef(props);
  latest.current = props;

  const levels = useMemo(() => levelsOf(countries ?? [], regions, towns), [countries, regions, towns]);
  const [kind, index] = focus?.key.split(' ') ?? [];
  const chosen = kind === 'countries' ? countries : kind === 'regions' ? regions : kind === 'towns' ? towns : undefined;
  const area = chosen?.[Number(index)];
  const outline = area?.rings;
  const areas = useMemo((): OnMap['areas'] => {
    // at every level: so close to a country the map has its regions
    const outlined = Object.fromEntries(Object.entries(levels).map(([level, it]) => [level, { ...it, outline }]));
    return { ...outlined, isQuiet: about !== 'places', isBackground: isFixed };
  }, [levels, outline, about, isFixed]);
  const onMap = useMemo(() => adventures.map((a) => ({ ...a, href: hrefOf(a.id) })), [adventures, hrefOf]);
  const ways = useMemo((): OnMap['routes'] => ({ routes: [{ id: 'all', lines: routes ?? [] }], isQuiet: true, isBackground: true }), [routes]);
  const peaks = useMemo(() => (summits ?? []).map(({ name, at: [longitude, latitude], elevationMeters }, i) => ({ id: String(i), name, longitude, latitude, elevationMeters, isReached: true })), [summits]);
  const marked = kind === 'summits' ? index : null;
  const content = useMemo((): OnMap => ({
    areas,
    routes: ways,
    summits: { peaks, marked, isQuiet: about !== 'summits' },
    adventures: {
      adventures: onMap, lit, unlit, hasLabels: isArrived,
      onOpen: (id) => latest.current.onOpen(id), onDrawn: () => latest.current.onDrawn?.(), onPoint: (id) => latest.current.onLight(id),
    },
  }), [areas, ways, peaks, marked, about, onMap, lit, unlit, isArrived]);
  const whole = useMemo(() => wholeOf({ adventures, countries, routes }), [adventures, countries, routes]);
  // one without a town has no color closer in
  const isBare = useMemo(() => area !== undefined && towns !== undefined && !isAnyIn(area, towns), [area, towns]);
  const maxZoom = marked !== null ? SUMMIT_ZOOM : isBare ? REGION_ZOOM : undefined;
  const wanted = useMemo(() => ({ ...(focus ?? whole), maxZoom }), [focus, whole, maxZoom]);
  /** What it went to last. */
  const went = useRef(wanted.key);

  useEffect(() => {
    const it = box.current!;
    const covered = () => coveredBy(latest.current.room(it.clientWidth, it.clientHeight));
    const shown = showHubMap(
      it,
      {
        content, covered: covered(), isFixed,
        focus: fliesIn ? null : wanted,
        view: fliesIn ? globe(it.clientWidth) : null,
        onReady: () => {
          setIsReady(true);
          latest.current.onReady();
          latest.current.onZoom?.(map.current!.view().zoom);
        },
        onMoved: ({ zoom }) => latest.current.onZoom?.(zoom),
      },
      (tap) => { if (tap.on !== 'nothing' && tap.on !== 'pins' && tap.on !== 'routes') latest.current.onPlace?.(...placeOf(tap.on, tap.ids[0])); },
      () => latest.current.onFailed(),
    );
    if (shown === null) return;
    map.current = shown;
    // A window of another size: what lies over the map, and what fits beside it, is another.
    let size = `${it.clientWidth} ${it.clientHeight}`;
    const resized = new ResizeObserver(() => {
      const now = `${it.clientWidth} ${it.clientHeight}`;
      if (now === size) return;
      size = now;
      shown.cover(covered());
      again.current();
    });
    resized.observe(it);
    return () => {
      resized.disconnect();
      map.current = null;
      shown.remove();
    };
    // made once: everything else is told to it
  }, []);

  useEffect(() => { map.current?.draw(content); }, [content]);

  /** To what it shows, once more: what it was on its way to may not fit any longer. */
  const again = useRef(() => {});
  const wasStopped = useRef(false);
  again.current = () => {
    if (isArrived) map.current?.go(wanted);
    else wasStopped.current = true;
  };

  const isOnItsWay = isReady && !isArrived && whole.points.length > 0;
  useEffect(() => {
    if (!isOnItsWay) return;
    let isGone = false;
    const timer = setTimeout(() => {
      void map.current?.fly(whole).then(() => {
        if (isGone) return;
        went.current = wasStopped.current ? '' : whole.key;
        setIsArrived(true);
        latest.current.onArrived?.();
      });
    }, PAUSE_MS);
    return () => {
      isGone = true;
      clearTimeout(timer);
    };
    // not again when more of it comes on the way
  }, [isOnItsWay]);

  useEffect(() => {
    if (!isArrived || went.current === wanted.key) return;
    went.current = wanted.key;
    map.current?.go(wanted);
  }, [wanted, isArrived]);

  return <div ref={box} className="live-map-box" role="region" aria-label={label} />;
}
