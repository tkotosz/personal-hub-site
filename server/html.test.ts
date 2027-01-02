import { expect, it } from 'vitest';
import { aboutAdventure, shortened } from './html.ts';

it('makes a description of a text: one line, cut after a word', () => {
  expect(shortened('From the mill\n to the sea. ')).toBe('From the mill to the sea.');
  const long = shortened('A long way, and then some more of it. '.repeat(10));
  expect(long.length).toBeLessThanOrEqual(201);
  expect(long).toMatch(/\w…$/);
  expect(shortened('x'.repeat(500))).toHaveLength(101);
});

it('says when and how far a trip without a text was, one of a single day by its date', () => {
  const about = (to: string) => aboutAdventure({ publicAddress: null, publicLakePage: null, publicTrail: null, publicTrip: { name: 'Owl Rock', text: null, from: '2026-06-13', to, distanceMeters: 187_000, preview: null } }, '/adventures/owl-rock')?.description;
  expect(about('2026-06-13')).toBe('13 June 2026, 187 km.');
  expect(about('2026-06-14')).toBe('13 to 14 June 2026, 187 km.');
});
