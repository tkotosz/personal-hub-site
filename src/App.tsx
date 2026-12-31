import { pageOf, partsOf } from '../shared/pages.ts';
import { useAsked } from './api.ts';
import { AdventurePage } from './pages/AdventurePage.tsx';
import { Home } from './pages/Home.tsx';
import { MapPage } from './pages/MapPage.tsx';
import { NotFound, Sources } from './pages/plain.tsx';
import { useAddress, useArrival } from './router.tsx';

/** `missing`: the address the server found nothing at, so nothing has to be asked again. */
export function App({ missing }: { missing: string | null }) {
  const { path, hash } = useAddress();
  const page = pageOf(path);
  useArrival(path, hash);

  // Whoever looks at an adventure has the whole menu; what the server said for a page without an answer is the same.
  const isAdventure = page.name === 'adventure' && missing !== path;
  const adventures = useAsked(isAdventure ? null : 'adventures').data?.publicAdventures;
  const numbers = useAsked(isAdventure ? null : 'numbers').data?.publicPlaces;
  const parts = isAdventure ? { map: true, adventures: true } : partsOf(adventures, numbers);

  if (missing === path) return <NotFound parts={parts} path={path} />;
  if (page.name === 'home') return <Home />;
  if (page.name === 'map') return <MapPage />;
  if (page.name === 'sources') return <Sources parts={parts} path={path} />;
  if (page.name === 'adventure') return <AdventurePage key={page.slug} slug={page.slug} parts={parts} path={path} />;
  return <NotFound parts={parts} path={path} />;
}
