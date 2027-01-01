import type { Texts } from '../content/site.ts';

/** Invented words of an owner, so that their parts can be seen and tested whatever is in `content/`. */
export const WRITTEN: Texts = {
  intro: 'Slow ways to the sea, and small programs for the evenings.',
  projects: [
    { name: 'Kettle Timer', text: 'Says when the tea is ready, and nothing else.', href: 'https://kettle.example.org' },
    { name: 'Owl Counter', text: 'Counts the owls of a night from the sound of it. So far there were three.', href: 'https://owls.example.org' },
  ],
  about: ['I walk and ride from one bakery to the next, and write down which was the best.', 'This site draws itself: I only choose what is on it.'],
};
export const UNWRITTEN: Texts = { intro: null, projects: [], about: [] };
