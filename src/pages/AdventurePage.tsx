import { Suspense, useEffect } from 'react';
import { TRAIL_SOURCES } from '../../content/trails.ts';
import type { AdventureKind, Photo, Trail, Trip } from '../../shared/answers.ts';
import { adventurePath, type Parts } from '../../shared/pages.ts';
import { useAsked } from '../api.ts';
import { ErrorBoundary } from '../ErrorBoundary.tsx';
import { Footer } from '../Footer.tsx';
import { TrailView, TripView, type Pictures } from '../kit.ts';
import { Menu } from '../Menu.tsx';
import { Problem } from '../Problem.tsx';
import { navigate, useTitle } from '../router.tsx';
import { NotFound } from './plain.tsx';

/** The addresses of the pictures are in the answers, so there is nothing to load for them. */
const PICTURES: Pictures = { small: (photo: Photo) => photo.picture.small, large: (photo: Photo) => photo.picture.large };

/** A trip or a trail: what it is, the address says; how it looks, the kit. */
export function AdventurePage({ slug, parts, path }: { slug: string; parts: Parts; path: string }) {
  const address = useAsked('address', { slug });
  const kind = address.data?.publicAddress?.kind;
  const current = address.data?.publicAddress?.slug;
  // it was given another address since
  useEffect(() => {
    if (current !== undefined && current !== slug) navigate(adventurePath(current), true);
  }, [current, slug]);

  if (address.state === 'here' && address.data.publicAddress === null) return <NotFound parts={parts} path={path} />;
  if (address.state === 'failed') return <Failed parts={parts} path={path} retry={address.retry} />;
  if (kind === undefined || current !== slug) return <Menu parts={parts} path={path} />;
  return <Shown slug={slug} kind={kind} parts={parts} path={path} />;
}

function Shown({ slug, kind, parts, path }: { slug: string; kind: AdventureKind; parts: Parts; path: string }) {
  const askedTrip = useAsked(kind === 'TRIP' ? 'trip' : null, { slug });
  const askedTrail = useAsked(kind === 'TRIP' ? null : 'trail', { slug });
  const asked = kind === 'TRIP' ? askedTrip : askedTrail;
  const it: Trip | Trail | null | undefined = kind === 'TRIP' ? askedTrip.data?.publicTrip : askedTrail.data?.publicTrail;
  useTitle(it === null ? 'Not found' : (it?.name ?? null));

  const menu = <Menu parts={parts} path={path} />;
  if (asked.state === 'failed') return <Failed parts={parts} path={path} retry={asked.retry} />;
  if (it === undefined) return menu;
  if (it === null) return <NotFound parts={parts} path={path} />;
  return (
    <>
      <ErrorBoundary instead={<Failed parts={parts} path={path} retry={() => location.reload()} />}>
        <Suspense fallback={menu}>
          {'days' in it ? <TripView trip={it} pictures={PICTURES} bar={menu} tools={null} /> : <TrailView trail={it} pictures={PICTURES} bar={menu} tools={null} />}
        </Suspense>
      </ErrorBoundary>
      {!('days' in it) && <Source slug={slug} />}
      <Footer />
    </>
  );
}

/** The site has no file of a trail: whoever wants one is sent to those who made it. */
function Source({ slug }: { slug: string }) {
  const source = Object.hasOwn(TRAIL_SOURCES, slug) ? TRAIL_SOURCES[slug] : undefined;
  if (source === undefined) return null;
  return <p className="trail-source">The trail, its stages and stamping points come from <a href={source.href}>{source.name}</a>. For its files and news, go there.</p>;
}

function Failed({ parts, path, retry }: { parts: Parts; path: string; retry: () => void }) {
  return (
    <>
      <Menu parts={parts} path={path} />
      <main className="text-page" id="content">
        <h1>Not now</h1>
        <Problem text="This adventure can't be loaded right now." retry={retry} />
      </main>
      <Footer />
    </>
  );
}
