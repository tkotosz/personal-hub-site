import '@tkotosz/adventure-kit/tokens.css';
import { setMapWorker } from '@tkotosz/adventure-kit/map';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { lazy } from 'react';

/**
 * The one door to what the site shares with the hub's own app: the views of a trip, a trail and lakes and the map, from the package
 * `@tkotosz/adventure-kit`. Only this file and `src/kit/` know it. The views and the map are files of their own that load when
 * they are needed; MapLibre comes only with a map.
 */

// Before the first map, and a file of the site: the policy allows no worker from anywhere else.
setMapWorker(workerUrl);

export const TripPage = lazy(() => import('./kit/TripPage.tsx'));
export const TrailPage = lazy(() => import('./kit/TrailPage.tsx'));
export const LakesPage = lazy(() => import('./kit/LakesPage.tsx'));
export const LakePage = lazy(() => import('./kit/LakePage.tsx'));
/** The map that needs WebGL: `LinesMap` is shown until it is there, and in a browser without. */
export const loadMap = () => import('./kit/LiveMap.tsx');

/** Small enough for the first download: the drawing of a lake, and what lines and times are made of. */
export { drawnLake, LakeDrawing } from '@tkotosz/adventure-kit/lakes';
export { decoded, decoded4 } from '@tkotosz/adventure-kit/map';
export { hoursMinutes } from '@tkotosz/adventure-kit/words';
