/** Who the site is about and what it says that comes from no service. Plain texts: change them here. */
export const SITE = {
  name: 'Tibor Kotosz',
  // TODO(owner): one sentence below the name.
  intro: 'My adventures and my projects, in one place.',
  github: 'https://github.com/tkotosz',
  /** Where the map has its background from, as the kit says: the only address besides our own that a page may ask anything from. */
  mapTiles: 'https://tiles.openfreemap.org',
};

// TODO(owner): the projects to show, the most important one first.
export const PROJECTS: { name: string; text: string; href: string }[] = [
  { name: 'Personal Hub', text: 'The platform behind this site: small services of my own behind one login.', href: 'https://github.com/tkotosz/personal-hub' },
  { name: 'This site', text: 'What you are looking at: a React app and a small server without a framework.', href: 'https://github.com/tkotosz/personal-hub-site' },
];

// TODO(owner): a few sentences about you, one text for each paragraph.
export const ABOUT: string[] = ['This site draws itself: the maps, days and numbers come from my own small platform, and I choose what is on it.'];
