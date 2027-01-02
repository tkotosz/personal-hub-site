import type { Adventure, Answers, KitListed } from './answers.ts';
import { listIn } from './lakes.ts';
import { LAKES_PATH, type Parts } from './pages.ts';

/** A piece of one of the owner's texts; with an address where words lead somewhere. */
export type Said = { text: string; href: string | null };
type There = { parts: Parts; adventures: Adventure[] | undefined; kits: KitListed[] | undefined; lakes: Answers['lakes'] | undefined };

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/;

/** The pieces of a text with links as `[words](address)`. Words whose page is not on the site (yet) are only words. */
export function saidIn(text: string, there: There): Said[] {
  // with its two groups, split gives: text, words, address, text, words, address, …, text
  const pieces = text.split(LINK);
  const said: Said[] = [];
  for (let i = 0; i < pieces.length; i += 3) {
    if (pieces[i] !== '') said.push({ text: pieces[i], href: null });
    if (i + 2 < pieces.length) said.push({ text: pieces[i + 1], href: isThere(pieces[i + 2], there) ? pieces[i + 2] : null });
  }
  return said;
}

function isThere(href: string, { parts, adventures = [], kits = [], lakes }: There): boolean {
  if (href.startsWith('https://')) return true;
  const [, of, slug] = /^\/(adventures|gear)\/([a-z0-9-]+)(?:#.+)?$/.exec(href) ?? [];
  if (of === 'adventures') return [...adventures, ...(lakes?.publicLakePages ?? [])].some((a) => a.slug === slug);
  if (of === 'gear') return kits.some((k) => k.slug === slug);
  const pages: Record<string, boolean> = {
    '/map': parts.map, '/#adventures': parts.adventures, '/gear': parts.gear, '/gear#bikes': kits.some((k) => k.describes !== null), '/#projects': parts.projects,
    [LAKES_PATH]: listIn(lakes) !== null,
  };
  return pages[href] ?? false;
}
