import { useEffect, useRef, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { SITE } from '../content/site.ts';

/** The address, and moving between pages without loading them anew. */
const changed = new Set<() => void>();
/** The first page is where the browser put it: only later ones are led to. */
let hasMoved = false;
/** How often someone was led somewhere: also counts a link to where they are already, as they may have scrolled away since. */
let moves = 0;
const tell = () => {
  hasMoved = true;
  moves++;
  for (const f of changed) f();
};
addEventListener('popstate', tell);

const listen = (f: () => void) => {
  changed.add(f);
  return () => { changed.delete(f); };
};

export function useAddress(): { path: string; search: URLSearchParams; hash: string } {
  const address = useSyncExternalStore(listen, () => location.pathname + location.search + location.hash);
  const { pathname, search, hash } = new URL(address, location.origin);
  return { path: pathname, search: new URLSearchParams(search), hash };
}

/** `isInPlace`: another state of the same page, so the page stays where it is and the way back does not go through it. */
export function navigate(href: string, isInPlace = false): void {
  if (isInPlace) history.replaceState(null, '', href);
  else {
    // as a browser does: no second step to where one is
    if (new URL(href, location.href).href !== location.href) history.pushState(null, '', href);
    if (!href.includes('#')) scrollTo(0, 0);
  }
  tell();
}

/** Where the page's own content begins: past the menu. */
export function focusContent(): void {
  const start = document.querySelector<HTMLElement>('h1') ?? document.getElementById('root')!;
  start.tabIndex = -1;
  start.focus({ preventScroll: true });
}

/** The link over every page that only the keyboard finds; before this code runs it leads to the element with the id in it. */
document.querySelector('.skip')?.addEventListener('click', (event) => {
  event.preventDefault();
  focusContent();
  document.activeElement?.scrollIntoView({ block: 'center' });
});

/** What a visitor does who goes on by themselves. */
const BY_HAND = ['wheel', 'touchmove', 'pointerdown', 'keydown'];

/**
 * After another page was opened: whoever listens to the page hears its name, and an address with a part of the page leads there.
 * `waiting`: how many answers the page still waits for. Each can bring the part or push it down, so it is led to again after
 * each, until all are there or the visitor goes on.
 */
export function useArrival(path: string, hash: string, waiting: number): void {
  const move = useSyncExternalStore(listen, () => moves);
  const sought = useRef<string | null>(null);
  useEffect(() => {
    sought.current = hash.length > 1 ? hash.slice(1) : null;
    if (sought.current === null) {
      if (hasMoved) focusContent();
      return;
    }
    const stop = () => { sought.current = null; };
    for (const what of BY_HAND) addEventListener(what, stop, { passive: true });
    return () => { for (const what of BY_HAND) removeEventListener(what, stop); };
  }, [path, hash, hash === '' ? null : move]);
  useEffect(() => {
    if (sought.current === null) return;
    document.getElementById(sought.current)?.scrollIntoView();
    if (waiting === 0) sought.current = null;
  }, [path, hash, move, waiting]);
}

/** Null: the general title. Undefined: not known yet, so the one that is there stays. */
export function useTitle(title: string | null | undefined): void {
  useEffect(() => { if (title !== undefined) document.title = title === null ? SITE.name : `${title} · ${SITE.name}`; }, [title]);
}

/** A link inside the site. With a key held it is the browser's, for a new tab. */
export function Link({ href, onClick, isInPlace, ...more }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; isInPlace?: boolean }) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(href, isInPlace);
  };
  return <a href={href} onClick={follow} {...more} />;
}
