import { pageOf, partsOf, type PageData } from '../shared/pages.ts';
import { useAsked } from './api.ts';
import { AdventurePage } from './pages/AdventurePage.tsx';
import { GearPage } from './pages/GearPage.tsx';
import { Home } from './pages/Home.tsx';
import { KitPage } from './pages/KitPage.tsx';
import { LakesPage } from './pages/LakesPage.tsx';
import { MapPage } from './pages/MapPage.tsx';
import { NotFound, Sources } from './pages/plain.tsx';
import { useAddress, useArrival } from './router.tsx';

/** `missing`: the address the server found nothing at, so nothing has to be asked again. `first`: what else it put into the page. */
export function App({ missing, first }: { missing: string | null; first: PageData }) {
  const { path, hash } = useAddress();
  const page = pageOf(path);

  // Whoever looks at an adventure has the map and the adventures in the menu; what the server said for a page without an answer is the same.
  const isAdventure = page.name === 'adventure' && missing !== path;
  const adventures = useAsked(isAdventure ? null : 'adventures');
  const numbers = useAsked(isAdventure ? null : 'numbers');
  const kits = useAsked('kits');
  const plans = useAsked(page.name === 'home' ? 'plans' : null);
  const lakes = useAsked(page.name === 'home' ? 'lakes' : null);
  const known = partsOf(adventures.data?.publicAdventures, numbers.data?.publicPlaces, kits.data?.publicKits, first.texts);
  const parts = isAdventure ? { ...known, map: true, adventures: true } : known;
  useArrival(path, hash, [adventures, numbers, kits, ...(page.name === 'home' ? [plans, lakes] : [])].filter((a) => a.state === 'waiting').length);

  if (missing === path) return <NotFound parts={parts} path={path} />;
  if (page.name === 'home') return <Home />;
  if (page.name === 'map') return <MapPage />;
  if (page.name === 'sources') return <Sources parts={parts} path={path} />;
  if (page.name === 'lakes') return <LakesPage parts={parts} path={path} />;
  if (page.name === 'adventure') return <AdventurePage key={page.slug} slug={page.slug} parts={parts} path={path} first={first.address?.slug === page.slug ? first.opening : undefined} />;
  if (page.name === 'gear') return <GearPage parts={parts} path={path} />;
  if (page.name === 'kit') return <KitPage key={page.slug} slug={page.slug} parts={parts} path={path} />;
  return <NotFound parts={parts} path={path} />;
}
