import { useEffect } from 'react';
import type { Address, TrailSource } from '../../shared/answers.ts';
import { colorsOf } from '../../shared/colors.ts';
import { adventurePath, type Opening, type Parts } from '../../shared/pages.ts';
import { known, useAsked } from '../api.ts';
import { FootLinks } from '../Footer.tsx';
import { LakePage, TrailPage, TripPage } from '../kit.ts';
import { Menu } from '../Menu.tsx';
import { navigate, useTitle } from '../router.tsx';
import { Failed, Opened, Waiting } from './opening.tsx';
import { NotFound } from './plain.tsx';

const WHAT = 'This adventure';

/** What is known of an adventure or a lake by whoever comes from a list with it. */
function fromList(slug: string): Opening | undefined {
  const all = known('adventures')?.publicAdventures ?? [];
  const it = all.find((a) => a.slug === slug);
  const lake = known('lakes')?.publicLakePages.find((p) => p.slug === slug);
  return it === undefined ? lake && { name: lake.name, text: lake.text } : { name: it.name, text: it.text, color: colorsOf(all).get(slug) };
}

/** A trip, a trail or a lake: what it is, the address says; how it looks, the kit. `first`: what the server has put into the page of it. */
export function AdventurePage({ slug, parts, path, first }: { slug: string; parts: Parts; path: string; first: Opening | undefined }) {
  const opening = first ?? fromList(slug);
  const address = useAsked('address', { slug });
  const kind = address.data?.publicAddress?.kind;
  const current = address.data?.publicAddress?.slug;
  // it was given another address since
  useEffect(() => {
    if (current !== undefined && current !== slug) navigate(adventurePath(current), true);
  }, [current, slug]);

  if (address.state === 'here' && address.data.publicAddress === null) return <NotFound parts={parts} path={path} />;
  if (address.state === 'failed') return <Failed parts={parts} path={path} what={WHAT} retry={address.retry} />;
  if (kind === undefined || current !== slug) return <Waiting parts={parts} path={path} opening={opening} />;
  return <Shown slug={slug} kind={kind} parts={parts} path={path} opening={opening} />;
}

function Shown({ slug, kind, parts, path, opening }: { slug: string; kind: Address['kind']; parts: Parts; path: string; opening: Opening | undefined }) {
  const isTrail = kind !== 'TRIP' && kind !== 'LAKE';
  const askedTrip = useAsked(kind === 'TRIP' ? 'trip' : null, { slug });
  const askedTrail = useAsked(isTrail ? 'trail' : null, { slug });
  const askedLake = useAsked(kind === 'LAKE' ? 'lake' : null, { slug });
  const asked = isTrail ? askedTrail : kind === 'TRIP' ? askedTrip : askedLake;
  const [trip, trail, lake] = [askedTrip.data?.publicTrip, askedTrail.data?.publicTrail, askedLake.data?.publicLakePage];
  const it = isTrail ? trail : kind === 'TRIP' ? trip : lake;
  useTitle(it === null ? 'Not found' : it?.name);

  const menu = <Menu parts={parts} path={path} />;
  if (asked.state === 'failed') return <Failed parts={parts} path={path} what={WHAT} retry={asked.retry} />;
  if (it === undefined) return <Waiting parts={parts} path={path} opening={opening} />;
  if (it === null) return <NotFound parts={parts} path={path} />;
  return (
    <Opened parts={parts} path={path} what={WHAT} opening={it}>
      {trip && <TripPage trip={trip} menu={menu} foot={<FootLinks />} />}
      {trail && <TrailPage trail={trail} color={opening?.color} menu={menu} foot={<><Source source={trail.source} /><FootLinks /></>} />}
      {lake && <LakePage lake={lake} menu={menu} foot={<FootLinks />} />}
    </Opened>
  );
}

/** The site has no file of a trail: whoever wants one is sent to those who made it. */
const Source = ({ source }: { source: TrailSource }) => (
  <p className="trail-source">The trail, its stages and stamping points come from <a href={source.url}>{source.name}</a>. For its files and news, go there.</p>
);
