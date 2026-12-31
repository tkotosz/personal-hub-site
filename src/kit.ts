import { lazy, type ComponentType } from 'react';
import type { MapProps } from './map/types.ts';

/**
 * The one door to what the site shares with the hub's own app: the views of a trip and of a trail and the map, from the package
 * `@tkotosz/adventure-kit`. Until the package is there, plain stand-ins with the same props are behind it; nothing else in the
 * site knows which of the two it gets. Each is a file of its own that loads when it is needed.
 */
export const TripView = lazy(() => import('./standins/TripView.tsx'));
export const TrailView = lazy(() => import('./standins/TrailView.tsx'));

/** The map that needs WebGL. Null: there is none yet, and `LinesMap` is shown, as in a browser without WebGL. */
export const loadMap: (() => Promise<{ default: ComponentType<MapProps> }>) | null = null;

export type { Pictures } from './standins/pictures.ts';
export { decoded } from './map/polyline.ts';
export { count, counted, dayText, hoursMinutes, kilometers, percentDone, spanOf, sportName } from '../shared/words.ts';
