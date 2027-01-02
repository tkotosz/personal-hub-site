import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from '../router.tsx';
import { boxOf, fitted, flat, pathOf, type Place } from './flat.ts';
import { placed, type Spot } from './labels.ts';
import type { Coordinate, MapAdventure, MapProps, Shape } from './types.ts';
import { wholeOf } from './whole.ts';

/**
 * The map without a background: everything as plain lines in an SVG. It is what a browser without WebGL gets, and what is there
 * until the real map has loaded.
 */
export default function LinesMap({ label, adventures, lit, unlit, onLight, hrefOf, onOpen, countries = [], regions = [], towns = [], summits = [], routes = [], focus = null, room }: MapProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [[width, height], setSize] = useState([0, 0]);
  useLayoutEffect(() => {
    const it = frame.current!;
    const measure = () => setSize([it.clientWidth, it.clientHeight]);
    measure();
    const watching = new ResizeObserver(measure);
    watching.observe(it);
    return () => watching.disconnect();
  }, []);

  const drawn = useMemo(() => adventures.map((a) => ({ ...a, donePath: pathOf(a.done), aheadPath: pathOf(a.ahead), box: boxOf([...a.done, ...a.ahead]) })), [adventures]);
  const faint = useMemo(() => pathOf(routes), [routes]);
  const whole = useMemo(() => boxOf([wholeOf({ adventures, countries, routes }).points]), [adventures, countries, routes]);
  const box = useMemo(() => (focus === null ? whole : boxOf([focus.points])), [focus?.key, whole]);
  // a phone has only room for the names
  const isNarrow = width < 820;
  const free = room(width, height);
  const place = box === null || width === 0 ? null : fitted(box, width, height, free);
  const names = place === null || focus !== null ? new Map<string, Spot>() : placed(
    [...drawn.filter((a) => !a.isUnder), ...drawn.filter((a) => a.isUnder)].flatMap((a) => (a.box === null ? [] : [{ id: a.id, text: isNarrow ? a.name : `${a.name} ${a.note}`, spots: spotsOf(a, place) }])),
    // as far beyond its room as the kit's map puts them
    { left: free.left - 32, top: free.top - 32, right: width - free.right + 32, bottom: height - free.bottom + 32 },
  );
  const styleOf = (id: string) => ({ opacity: (lit === null ? unlit?.includes(id) : lit !== id) ? 0.25 : undefined });

  return (
    <div ref={frame} className={unlit === undefined ? 'lines-map' : 'lines-map is-lighting-up'} role="region" aria-label={label}>
      {place !== null && (
        <svg width={width} height={height} aria-hidden="true">
          <g transform={`translate(${place.x.toFixed(2)} ${place.y.toFixed(2)}) scale(${place.scale.toFixed(3)})`}>
            <Shapes shapes={countries} className="country" />
            <Shapes shapes={regions} className="region" />
            <Shapes shapes={towns} className="town" />
            {faint !== '' && <path className="ways" d={faint} />}
            {drawn.map((a) => (
              <g key={a.id} className="adventure" style={{ color: a.color, ...styleOf(a.id) }} data-adventure={a.id}>
                <path className="glow" d={a.donePath} />
                <path className="ahead" d={a.aheadPath} />
                <path className="done" d={a.donePath} />
                <path className="touch" d={a.donePath + a.aheadPath} onClick={() => onOpen(a.id)} onPointerEnter={() => onLight(a.id)} onPointerLeave={() => onLight(null)} />
              </g>
            ))}
          </g>
          {summits.map((s) => {
            const [x, y] = inWindow(s.at, place);
            return <path key={`${s.name} ${s.at}`} className="summit" d={`M${x.toFixed(1)} ${(y - 5).toFixed(1)}l5 9h-10z`} />;
          })}
        </svg>
      )}
      {drawn.flatMap((a) => {
        const spot = names.get(a.id);
        return spot === undefined ? [] : [
          <Link key={a.id} className={a.done.length === 0 ? 'map-name ahead' : 'map-name'} href={hrefOf(a.id)} style={{ left: spot[0], top: spot[1], '--c': a.color, ...styleOf(a.id) } as CSSProperties}
            onPointerEnter={() => onLight(a.id)} onPointerLeave={() => onLight(null)} onFocus={() => onLight(a.id)} onBlur={() => onLight(null)}>
            {a.name} {!isNarrow && a.note !== '' && <small>{a.note}</small>}
          </Link>,
        ];
      })}
      {focus !== null && place !== null && box !== null && (
        <p className="map-place" style={{ left: place.x + ((box.left + box.right) / 2) * place.scale, top: place.y + box.top * place.scale - 12 }}>{focus.name}</p>
      )}
      <Link className="map-credit" href="/sources">© OpenStreetMap contributors</Link>
    </div>
  );
}

const inWindow = (point: Coordinate, { scale, x, y }: Place): Spot => {
  const [flatX, flatY] = flat(point);
  return [x + flatX * scale, y + flatY * scale];
};

/** Places along an adventure's longest line its name can stand at: its middle first. One that lies under the others has all its lines to find a place. */
function spotsOf({ done, ahead, isUnder }: MapAdventure, place: Place): Spot[] {
  const lines = [...done, ...ahead].filter((l) => l.length > 0).sort((a, b) => b.length - a.length).slice(0, isUnder ? undefined : 1);
  return lines.flatMap((line) => [0.5, 0.25, 0.75, 0, 1].map((share) => inWindow(line[Math.round(share * (line.length - 1))], place)));
}

function Shapes({ shapes, className }: { shapes: Shape[]; className: string }) {
  const paths = useMemo(() => shapes.map((s) => pathOf(s.rings, true)), [shapes]);
  return paths.map((d, i) => <path key={i} className={className} d={d} fillOpacity={0.05 + shapes[i].strength * 0.045} />);
}
