import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import type { Bag, Kit, KitPhoto } from '../../shared/answers.ts';
import { isFor, shortSum, sumOf, sumShown } from '../../shared/gear.ts';
import { Photo } from '../Photo.tsx';
import { Row } from './Lines.tsx';
import { middleOf } from './outline.ts';

const outlineOf = (photo: KitPhoto, bag: string | null): string | undefined => photo.outlines.find((o) => o.bag === bag)?.path;

/** Two arrows going round. */
const TurnIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 0 1 14-4.5L20.5 9M20.5 4v5h-5M20 13a8 8 0 0 1-14 4.5L3.5 15M3.5 20v-5h5" /></svg>
);

/**
 * The photo of it all packed, and what is in each bag. Touch a bag, on the photo or in the list: it stays in daylight and the
 * rest goes dark. `bags`: those with something in them. Without any, a bike is not packed: these are only more photos of it.
 */
export function Packed({ kit, bags, variant }: { kit: Kit; bags: Bag[]; variant: string | null }) {
  const [turned, setSide] = useState(0);
  // a newer answer can have fewer photos
  const side = turned < kit.photos.length ? turned : 0;
  const [chosen, setChosen] = useState<string | null>(null);
  /** The one the mouse is on: lit as long as it is. */
  const [over, setOver] = useState<string | null>(null);
  /** The last choice was made with the keyboard: what has the focus may be gone then. */
  const byKeys = useRef(false);
  const isThere = (name: string | null) => bags.some((b) => b.name === name);
  const bag = bags.find((b) => b.name === chosen) ?? null;
  const photo = kit.photos[side];
  const isPacked = kit.describes === null || bags.length > 0;
  const next = kit.photos[(side + 1) % kit.photos.length];
  const lit = isThere(over) ? over : (bag?.name ?? null);

  function choose(name: string | null) {
    setChosen(name);
    setOver(null);
    // a bag that is only on the other photo brings that one
    const other = kit.photos.findIndex((p) => outlineOf(p, name) !== undefined);
    if (name !== null && outlineOf(photo, name) === undefined && other >= 0) setSide(other);
  }
  function turn() {
    setSide((side + 1) % kit.photos.length);
    setOver(null);
    if (outlineOf(next, chosen) === undefined) setChosen(null);
  }
  const byMouse = (name: string | null) => (event: PointerEvent) => { if (event.pointerType === 'mouse') setOver(name); };
  const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { byKeys.current = true; choose(null); } };

  return (
    <section className={bags.length === 0 ? 'packed is-alone' : 'packed'} aria-label={isPacked ? 'All of it packed' : 'Photos'} onKeyDown={onEscape}>
      <div className="shot" style={{ '--shape': Math.max(1, photo.width / photo.height) } as CSSProperties}>
        {kit.photos.map((p, i) => (
          <div key={p.picture.large} className={i === side ? 'shot-side is-shown' : 'shot-side'}>
            <Photo picture={p.picture} alt={[isPacked ? `${kit.name}, all packed` : kit.name, p.title].filter(Boolean).join('. ')} sizes={bags.length === 0 ? '(max-width: 1220px) 100vw, 1180px' : '(max-width: 819px) 100vw, 775px'} isFirst={i === 0} />
          </div>
        ))}
        <Outlines key={side} photo={photo} bags={bags} chosen={bag?.name ?? null} lit={lit} onChoose={choose} byMouse={byMouse} />
        {kit.photos.length > 1 && <button type="button" className="turn" onClick={turn}><TurnIcon />{next.title === null ? 'See the other side' : `See it: ${next.title}`}</button>}
      </div>
      {bags.length > 0 && <Inside kit={kit} bags={bags} bag={bag} variant={variant} byKeys={byKeys} onChoose={choose} byMouse={byMouse} />}
    </section>
  );
}

type Choosing = { onChoose: (bag: string | null) => void; byMouse: (bag: string | null) => (event: PointerEvent) => void };

/** Over the photo: everything but the lit bag dark, with a soft edge, and a button in the shape of each bag. */
function Outlines({ photo, bags, chosen, lit, onChoose, byMouse }: { photo: KitPhoto; bags: Bag[]; chosen: string | null; lit: string | null } & Choosing) {
  const id = useId();
  const path = outlineOf(photo, lit);
  /** The last one stays cut out while the dark goes away. */
  const [hole, setHole] = useState(path);
  if (path !== undefined && path !== hole) setHole(path);
  const { width, height } = photo;
  /** Dots and edges are as large on every photo, whatever it is measured in. */
  const unit = width / 1500;
  return (
    <svg className={path === undefined ? undefined : 'is-lit'} viewBox={`0 0 ${width} ${height}`} role="group" aria-label="Bags on the photo">
      <defs>
        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={5 * unit} /></filter>
        <mask id={`${id}rest`}>
          <rect x={-0.02 * width} y={-0.02 * height} width={1.04 * width} height={1.04 * height} fill="#fff" />
          {hole !== undefined && <path className="hole" d={hole} fill="#000" filter={`url(#${id}soft)`} />}
        </mask>
      </defs>
      {/* a little beyond the photo, or a bright line stays at its edges */}
      <rect className="dark" x={-0.02 * width} y={-0.02 * height} width={1.04 * width} height={1.04 * height} mask={`url(#${id}rest)`} />
      {photo.outlines.filter((o) => bags.some((b) => b.name === o.bag)).map(({ bag, path: d }) => (
        <g key={bag}>
          <path className="bag" d={d} tabIndex={0} role="button" aria-label={bag} aria-pressed={bag === chosen} onPointerEnter={byMouse(bag)} onPointerLeave={byMouse(null)}
            onClick={() => onChoose(bag === chosen ? null : bag)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              onChoose(bag === chosen ? null : bag);
            }} />
          <g className="dot" transform={`translate(${middleOf(d).join(' ')}) scale(${unit})`}><circle className="dot-ring" r="20" /><circle className="dot-middle" r="9" /></g>
        </g>
      ))}
    </svg>
  );
}

/** Beside the photo: the bags, or what is in the chosen one. */
function Inside({ kit, bags, bag, variant, byKeys, onChoose, byMouse }: { kit: Kit; bags: Bag[]; bag: Bag | null; variant: string | null; byKeys: RefObject<boolean> } & Choosing) {
  const box = useRef<HTMLDivElement>(null);
  const before = useRef(bag?.name ?? null);
  // The list and the button that leads back to it take each other's place: the keyboard goes on from there.
  useEffect(() => {
    const last = before.current;
    before.current = bag?.name ?? null;
    if (last === before.current) return;
    box.current?.scrollTo(0, 0);
    const isByKeys = byKeys.current;
    byKeys.current = false;
    if (!isByKeys || document.activeElement !== document.body) return;
    const next = bag === null ? [...box.current!.querySelectorAll<HTMLElement>('[data-bag]')].find((e) => e.dataset.bag === last) : box.current!.querySelector<HTMLElement>('.back');
    next?.focus({ preventScroll: true });
  }, [bag?.name]);
  const choose = (name: string | null) => (event: MouseEvent) => {
    // a click of the keyboard, or of a screen reader
    byKeys.current = event.detail === 0;
    onChoose(name);
  };
  const hasOutlines = kit.photos.some((p) => p.outlines.length > 0);
  const liters = (b: Bag) => (b.liters === null ? '' : `${b.liters} L`);
  return (
    <div className="inside" ref={box}>
      {bag === null ? (
        <>
          <h2>What is where</h2>
          <p className="sum">{hasOutlines ? 'Touch a bag to look inside.' : 'Choose a bag to look inside.'}</p>
          <ul>
            {bags.map((b) => (
              <li key={b.name}>
                <button type="button" className="row" data-bag={b.name} onClick={choose(b.name)} onPointerEnter={byMouse(b.name)} onPointerLeave={byMouse(null)}>
                  <span><b>{b.name}</b>{b.liters !== null && <small>{liters(b)}</small>}</span>
                  <span className="row-weight num">{shortSum(sumOf(b.sums, variant))}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <button type="button" className="back" onClick={choose(null)}>All bags</button>
          <div aria-live="polite">
            <h2>{bag.name}</h2>
            <p className="sum num">{[liters(bag), sumShown(sumOf(bag.sums, variant), ' inside')].filter(Boolean).join(', ')}</p>
          </div>
          <ul>{kit.groups.flatMap((g) => g.lines).filter((l) => l.bag === bag.name && isFor(l, variant)).map((line, i) => <Row key={i} line={line} />)}</ul>
        </>
      )}
    </div>
  );
}
