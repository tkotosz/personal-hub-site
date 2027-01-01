/** Who the site is about. */
export const SITE = {
  name: 'Tibor Kotosz',
  github: 'https://github.com/tkotosz',
  /** Where the map has its background from, as the kit says: the only address besides our own that a page may ask anything from. */
  mapTiles: 'https://tiles.openfreemap.org',
};

/** What the owner says in their own words. What is not written yet (null, or an empty list) is left out: on no page, and not in the menu. */
export type Texts = {
  /** One sentence below the name; also what a search engine and a link's preview say of the site. */
  intro: string | null;
  /** The most important one first. */
  projects: { name: string; text: string; href: string }[];
  /** One text for each paragraph. */
  about: string[];
};

/** Plain texts: write them here, and nothing that only stands in for one. What each looks like: `mock/texts.ts`. */
export const TEXTS: Texts = {
  // TODO(owner)
  intro: null,
  // TODO(owner)
  projects: [],
  // TODO(owner)
  about: [],
};
