import { useEffect, useState } from 'react';
import type { Kit } from '../../shared/answers.ts';
import { firstVariant, isFor } from '../../shared/gear.ts';
import { kitPath, type Parts } from '../../shared/pages.ts';
import { useAsked } from '../api.ts';
import { Footer } from '../Footer.tsx';
import { Entry } from '../gear/Entry.tsx';
import { GearTitle } from '../gear/GearTitle.tsx';
import { Kind } from '../gear/Lines.tsx';
import { Packed } from '../gear/Packed.tsx';
import { Total } from '../gear/Total.tsx';
import { Menu } from '../Menu.tsx';
import { Problem } from '../Problem.tsx';
import { navigate, useTitle } from '../router.tsx';
import { NotFound } from './plain.tsx';

/** One kit. Its name, text and the tabs are the same as the server's (`firstOfKit` in server/html.ts), so nothing moves when this code runs. */
export function KitPage({ slug, parts, path }: { slug: string; parts: Parts; path: string }) {
  const asked = useAsked('kit', { slug });
  const kits = useAsked('kits').data?.publicKits ?? [];
  const kit = asked.data?.publicKit;
  /** From the list, while the kit itself is on its way. */
  const listed = kits.find((k) => k.slug === slug);
  const current = kit?.slug;
  // it was given another address since
  useEffect(() => {
    if (current !== undefined && current !== slug) navigate(kitPath(current), true);
  }, [current, slug]);
  useTitle(asked.state === 'here' ? (kit?.name ?? 'Not found') : listed?.name);

  if (kit === null) return <NotFound parts={parts} path={path} />;
  const text = (kit ?? listed)?.text ?? null;
  return (
    <>
      <Menu parts={parts} path={path} />
      <GearTitle kits={kits} kit={kit ?? listed ?? null} />
      <main className="gear" id="content">
        {asked.state === 'failed' && <Problem text="This kit can't be loaded right now." retry={asked.retry} />}
        {text !== null && (kit ?? listed)!.describes === null && <p className="lead">{text}</p>}
        {kit !== undefined && kit.slug === slug && <Shown kit={kit} path={path} />}
      </main>
      {(kit !== undefined || asked.state === 'failed') && <Footer />}
    </>
  );
}

const partId = (group: number): string => `part-${group + 1}`;

function Shown({ kit, path }: { kit: Kit; path: string }) {
  const [variant, setVariant] = useState(firstVariant(kit));
  const lines = kit.groups.flatMap((g) => g.lines);
  const now = lines.filter((l) => isFor(l, variant));
  const bags = kit.bags.filter((b) => now.some((l) => l.bag === b.name));
  const isBike = kit.describes !== null;
  /** Without bags to touch, a bike's first photo is only beside what is said of it, when it has no picture of its own. */
  const photos = isBike && bags.length === 0 && kit.describes?.picture === null ? kit.photos.slice(1) : kit.photos;
  const hasPacked = photos.length > 0;
  const said = new Set([...now.map((l) => l.weight), kit.describes?.weight].map((w) => w?.from));
  return (
    <>
      {isBike && <Entry kit={kit} isOwnPage isFirst />}
      {kit.variants.length > 1 && (
        <div className="variants" role="group" aria-label="What it is packed for">
          {kit.variants.map((v) => <button key={v} type="button" aria-pressed={v === variant} onClick={() => setVariant(v)}>{v}</button>)}
        </div>
      )}
      {hasPacked && <Packed kit={{ ...kit, photos }} bags={bags} variant={variant} />}
      {!isBike && <Total kit={kit} variant={variant} path={path} partId={partId} />}
      <div className="kinds">
        {kit.groups.map((g, i) => <Kind key={i} id={partId(i)} group={g} variant={variant} hasSum={!isBike} hasBags={!hasPacked} />)}
      </div>
      {said.has('MAKER') && <p className="gear-note">“About” is what the maker says{said.has('SCALE') && `; the other things I weighed myself${isBike ? '' : ', and the sums count both'}`}.</p>}
    </>
  );
}
