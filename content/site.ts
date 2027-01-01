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
  /** One text for each paragraph. Words can lead somewhere, as `[words](address)`: until that page is on the site they are only words. */
  about: string[];
};

/** Plain texts: write them here, and nothing that only stands in for one. What each looks like: `mock/texts.ts`. */
export const TEXTS: Texts = {
  intro: 'I cross countries on foot and by bike, and write software in between.',
  projects: [
    { name: 'Personal Hub', text: 'The platform behind this site: small services of my own for everything from activities to bills, behind one login.', href: 'https://github.com/tkotosz/personal-hub' },
    { name: 'Wornways', text: 'Turns recorded rides and walks into a short video, the routes glowing over a street map. The files you add never leave your device.', href: 'https://github.com/tkotosz/wornways' },
    { name: 'nilmail', text: 'Sort your Gmail inbox one swipe at a time.', href: 'https://github.com/tkotosz/nilmail' },
    { name: 'Tálválogató', text: 'Plan a week of Teletál lunches by swiping through the menu. Unofficial.', href: 'https://github.com/tkotosz/talvalogato' },
    { name: 'Turnout', text: 'A PHP framework where an application is one pipeline, and PHPStan checks that no error is left unhandled.', href: 'https://github.com/tkotosz/turnout' },
    { name: 'Ackroyd', text: 'A command-line toolkit for Adobe Commerce in the cloud, for developers and their agents.', href: 'https://github.com/tkotosz/ackroyd' },
  ],
  about: [
    "I'm a software developer from Hungary. I spend my weekdays writing [PHP](/#projects). When I'm not at a keyboard, I'm probably out there somewhere, on a [bike](/gear#bikes) or on foot.",
    "I'm walking the [Blue Trail](/adventures/orszagos-kektura-2025) across Hungary from stamp to stamp and riding its counterpart for bikes, the [Horizont](/adventures/horizont-2026). In between there are longer trips: in 2026 I rode from [Balaton to the Adriatic](/adventures/balaton-adria-2026) and around [the west of Slovenia](/adventures/slovenia-west-loop-2026).",
    'This site draws itself. My watch records where I went, [a small platform of my own](https://github.com/tkotosz/personal-hub) turns that into days, maps and numbers, and I choose what you see here.',
  ],
};
