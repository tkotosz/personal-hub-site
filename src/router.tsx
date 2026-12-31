import { useEffect, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react';
import { SITE } from '../content/site.ts';

/** The address, and moving between pages without loading them anew. */
const changed = new Set<() => void>();
/** The first page is where the browser put it: only later ones are led to. */
let hasMoved = false;
const tell = () => {
  hasMoved = true;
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
    history.pushState(null, '', href);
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

/** After another page was opened: whoever listens to the page hears its name, and an address with a part of the page leads there. */
export function useArrival(path: string, hash: string): void {
  useEffect(() => {
    if (hash.length > 1) document.getElementById(hash.slice(1))?.scrollIntoView();
    else if (hasMoved) focusContent();
  }, [path, hash]);
}

export function useTitle(title: string | null): void {
  useEffect(() => { document.title = title === null ? SITE.name : `${title} · ${SITE.name}`; }, [title]);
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
