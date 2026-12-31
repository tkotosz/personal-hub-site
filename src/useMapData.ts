import { useEffect, useMemo, useState } from 'react';
import type { Adventure, Numbers } from '../shared/answers.ts';
import { useAsked } from './api.ts';
import { decoded } from './kit.ts';
import { onMap, shapesOf } from './map/adventures.ts';

/** Only after the page is drawn: the map is the last thing to wait for. */
function useLater(): boolean {
  const [isLater, setIsLater] = useState(false);
  useEffect(() => {
    // Safari has no requestIdleCallback
    const timer = setTimeout(() => setIsLater(true), 50);
    return () => clearTimeout(timer);
  }, []);
  return isLater;
}

/** What the map shows from far away: the adventures at once, then the countries and the faint ways. What does not come is just not on it. */
export function useMapData(adventures: Adventure[] | undefined, numbers: Numbers | null | undefined) {
  const isLater = useLater();
  const hasPlaces = isLater && numbers !== null && numbers !== undefined;
  const countries = useAsked(hasPlaces ? 'countries' : null).data?.publicPlaces?.countries;
  const routes = useAsked(isLater ? 'routes' : null).data?.publicRoutes?.lines;
  return {
    adventures: useMemo(() => onMap(adventures ?? []), [adventures]),
    countries: useMemo(() => shapesOf(countries ?? []), [countries]),
    routes: useMemo(() => (routes ?? []).map((l) => decoded(l, 4)), [routes]),
  };
}
