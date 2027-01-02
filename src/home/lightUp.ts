import { useCallback, useEffect, useMemo, useState, type RefObject } from 'react';
import { asTheyBegan } from '../../shared/colors.ts';
import type { MapAdventure } from '../map/types.ts';

/**
 * When the page loads, the adventures on the map are dim and light up one after the other, in the order they began, the lakes
 * among them as one. It is for the
 * visits without the flight from the globe, and once for each load of the page. Whatever happens, in the end all are lit.
 */
const STEP_MS = 350;
/** How long one takes to come up, on the kit's map and on the plain one (map.css). */
const RISE_MS = 600;
/** Until the last one is there, however many they are. */
const LONGEST_MS = 3000;
/** More often than this nothing changes: each time the whole map is told. */
const SHORTEST_TICK_MS = 100;
/** The dim map is looked at for a moment first, while it comes in. */
const LOOK_MS = 700;
/** A map that is not there by then is not waited for: the plain one shows it. */
const PATIENCE_MS = 3000;

export const orderOf = (adventures: MapAdventure[]): string[] =>
  asTheyBegan(adventures.filter((a) => a.done.length + a.ahead.length > 0).map(({ id, from }) => ({ slug: id, from }))).map((a) => a.slug);

/** From one to the next. */
export const stepOf = (count: number): number => Math.min(STEP_MS, (LONGEST_MS - RISE_MS) / Math.max(1, count - 1));
/** How many are lit so long after the first. */
export const litAfter = (ms: number, count: number): number => Math.min(count, Math.round(ms / stepOf(count)) + 1);

/** The home page was there since the page loaded: on the way back everything is lit. */
let wasHere = false;

/**
 * `unlit`: what is not lit yet; undefined once there is nothing to wait for. `onDrawn`: to be called when the map has its lines.
 * `end`: lights all at once, as soon as somebody does something with the map.
 */
export function useLightUp(adventures: MapAdventure[], map: RefObject<HTMLElement | null>, isFlight: boolean) {
  const [state, setState] = useState<'waiting' | 'running' | 'over'>(() => (wasHere || isFlight || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'over' : 'waiting'));
  const [left, setLeft] = useState<string[]>([]);
  const [isDrawn, setIsDrawn] = useState(false);
  const order = useMemo(() => orderOf(adventures), [adventures]);
  const isWatched = useWatched(map, state === 'waiting');
  useEffect(() => { wasHere = true; }, []);

  const canBegin = state === 'waiting' && isWatched && order.length > 0;
  useEffect(() => {
    if (!canBegin) return;
    const timer = setTimeout(() => {
      setLeft(order);
      setState('running');
    }, isDrawn ? LOOK_MS : PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [canBegin, isDrawn, order]);

  useEffect(() => {
    if (state !== 'running') return;
    // by the clock, so that a slow phone or a tab in the background does not take longer
    const [all, began] = [left, performance.now()];
    const next = () => {
      const lit = litAfter(performance.now() - began, all.length);
      setLeft(all.slice(lit));
      if (lit === all.length) clearInterval(timer);
    };
    const timer = setInterval(next, Math.max(SHORTEST_TICK_MS, stepOf(all.length)));
    next();
    return () => clearInterval(timer);
    // what is left only changes in here
  }, [state]);

  return {
    unlit: state === 'waiting' ? order : state === 'running' ? left : undefined,
    onDrawn: useCallback(() => setIsDrawn(true), []),
    end: useCallback(() => setState('over'), []),
  };
}

/** Whether somebody can see the element now: the tab is in front and enough of it is in the window. */
function useWatched(element: RefObject<HTMLElement | null>, isAsked: boolean): boolean {
  const [isWatched, setIsWatched] = useState(false);
  useEffect(() => {
    if (!isAsked || element.current === null) return;
    let isInWindow = false;
    const tell = () => setIsWatched(isInWindow && document.visibilityState === 'visible');
    const watching = new IntersectionObserver((entries) => {
      isInWindow = entries.at(-1)!.isIntersecting;
      tell();
    }, { threshold: 0.35 });
    watching.observe(element.current);
    document.addEventListener('visibilitychange', tell);
    return () => {
      watching.disconnect();
      document.removeEventListener('visibilitychange', tell);
    };
  }, [element, isAsked]);
  return isWatched;
}
