import { useEffect, useMemo, useState } from 'react';
import type { Adventure, Answers, Numbers } from '../shared/answers.ts';
import { useAsked } from './api.ts';
import { decoded4 } from './kit.ts';
import { lakesOnMap, onMap, shapesOf } from './map/adventures.ts';

/** So long after the page is drawn, or after `hasBegun`. */
export function useLater(ms: number, hasBegun = true): boolean {
  const [isLater, setIsLater] = useState(false);
  useEffect(() => {
    if (!hasBegun) return;
    const timer = setTimeout(() => setIsLater(true), ms);
    return () => clearTimeout(timer);
  }, [ms, hasBegun]);
  return isLater;
}

/** What the map shows from far away: the adventures at once, with the lakes under them where they are given, then the countries and the faint ways. What does not come is just not on it. */
export function useMapData(adventures: Adventure[] | undefined, numbers: Numbers | null | undefined, lakes?: Answers['lakes']) {
  // the map is the last thing to wait for; Safari has no requestIdleCallback
  const isLater = useLater(50);
  const hasPlaces = isLater && numbers !== null && numbers !== undefined;
  const countries = useAsked(hasPlaces ? 'countries' : null).data?.publicPlaces?.countries;
  const routes = useAsked(isLater ? 'routes' : null).data?.publicRoutes?.lines;
  return {
    adventures: useMemo(() => [...lakesOnMap(lakes), ...onMap(adventures ?? [])], [adventures, lakes]),
    countries: useMemo(() => shapesOf(countries ?? []), [countries]),
    routes: useMemo(() => (routes ?? []).map((l) => decoded4(l)), [routes]),
  };
}
