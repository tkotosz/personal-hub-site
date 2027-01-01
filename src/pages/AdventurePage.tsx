import { Suspense, useEffect } from 'react';
import type { AdventureKind, Trail, TrailSource, Trip } from '../../shared/answers.ts';
import { colorsOf } from '../../shared/colors.ts';
import { adventurePath, type Opening, type Parts } from '../../shared/pages.ts';
import { known, useAsked } from '../api.ts';
import { ErrorBoundary } from '../ErrorBoundary.tsx';
import { FootLinks, Footer } from '../Footer.tsx';
import { TrailPage, TripPage } from '../kit.ts';
import { Menu } from '../Menu.tsx';
import { Problem } from '../Problem.tsx';
import { navigate, useTitle } from '../router.tsx';
import { NotFound } from './plain.tsx';

/** What is known of an adventure by whoever comes from the list of them. */
function fromList(slug: string): Opening | undefined {
  const all = known('adventures')?.publicAdventures ?? [];
  const it = all.find((a) => a.slug === slug);
  return it && { name: it.name, text: it.text, color: colorsOf(all).get(slug) };
}

/** A trip or a trail: what it is, the address says; how it looks, the kit. `first`: what the server has put into the page of it. */
export function AdventurePage({ slug, parts, path, first }: { slug: string; parts: Parts; path: string; first: Opening | undefined }) {
  const opening = first ?? fromList(slug);
  const address = useAsked('address', { slug });
  const kind = address.data?.publicAddress?.kind;
  const current = address.data?.publicAddress?.slug;
  // it was given another address since
  useEffect(() => {
    if (current !== undefined && current !== slug) navigate(adventurePath(current), true);
  }, [current, slug]);

  // a lake has no page here yet
  if (address.state === 'here' && (address.data.publicAddress === null || kind === 'LAKE')) return <NotFound parts={parts} path={path} />;
  if (address.state === 'failed') return <Failed parts={parts} path={path} retry={address.retry} />;
  if (kind === undefined || kind === 'LAKE' || current !== slug) return <Waiting parts={parts} path={path} opening={opening} />;
  return <Shown slug={slug} kind={kind} parts={parts} path={path} opening={opening} />;
}

/** Until the adventure is there. The same markup as the server's (`firstOfPage` in server/html.ts), so nothing goes away or moves; a test compares them. */
function Waiting({ parts, path, opening }: { parts: Parts; path: string; opening: Opening | undefined }) {
  useTitle(opening?.name);
  return (
    <div className="opening">
      <Menu parts={parts} path={path} />
      {opening !== undefined && <main className="text-page" id="content"><h1>{opening.name}</h1>{opening.text !== null && <p>{opening.text}</p>}</main>}
    </div>
  );
}

function Shown({ slug, kind, parts, path, opening }: { slug: string; kind: AdventureKind; parts: Parts; path: string; opening: Opening | undefined }) {
  const askedTrip = useAsked(kind === 'TRIP' ? 'trip' : null, { slug });
  const askedTrail = useAsked(kind === 'TRIP' ? null : 'trail', { slug });
  const asked = kind === 'TRIP' ? askedTrip : askedTrail;
  const it: Trip | Trail | null | undefined = kind === 'TRIP' ? askedTrip.data?.publicTrip : askedTrail.data?.publicTrail;
  useTitle(it === null ? 'Not found' : it?.name);

  const menu = <Menu parts={parts} path={path} />;
  if (asked.state === 'failed') return <Failed parts={parts} path={path} retry={asked.retry} />;
  if (it === undefined) return <Waiting parts={parts} path={path} opening={opening} />;
  if (it === null) return <NotFound parts={parts} path={path} />;
  return (
    <ErrorBoundary instead={<Failed parts={parts} path={path} retry={() => location.reload()} />}>
      <Suspense fallback={<Waiting parts={parts} path={path} opening={it} />}>
        {'days' in it
          ? <TripPage trip={it} menu={menu} foot={<FootLinks />} />
          : <TrailPage trail={it} color={opening?.color} menu={menu} foot={<><Source source={it.source} /><FootLinks /></>} />}
      </Suspense>
    </ErrorBoundary>
  );
}

/** The site has no file of a trail: whoever wants one is sent to those who made it. */
const Source = ({ source }: { source: TrailSource }) => (
  <p className="trail-source">The trail, its stages and stamping points come from <a href={source.url}>{source.name}</a>. For its files and news, go there.</p>
);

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
