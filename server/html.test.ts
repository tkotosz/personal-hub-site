import { expect, it } from 'vitest';
import { shortened } from './html.ts';

it('makes a description of a text: one line, cut after a word', () => {
  expect(shortened('From the mill\n to the sea. ')).toBe('From the mill to the sea.');
  const long = shortened('A long way, and then some more of it. '.repeat(10));
  expect(long.length).toBeLessThanOrEqual(201);
  expect(long).toMatch(/\w…$/);
  expect(shortened('x'.repeat(500))).toHaveLength(101);
});
