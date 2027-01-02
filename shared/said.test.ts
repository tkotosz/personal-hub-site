import { expect, it } from 'vitest';
import type { Adventure, Answers, KitListed } from './answers.ts';
import { saidIn } from './said.ts';

const NOTHING = { map: false, adventures: false, gear: false, projects: false, about: true };
const adventures = [{ slug: 'owl-rock' }] as Adventure[];
const list = { slug: 'weekend', describes: null } as KitListed;
const bike = { slug: 'heron', describes: { name: 'Heron' } } as KitListed;
const there = { parts: NOTHING, adventures, kits: [list], lakes: undefined };
const leads = (href: string, more = {}) => saidIn(`[it](${href})`, { ...there, ...more })[0].href !== null;

it('cuts a text at its links', () => {
  expect(saidIn('I climb [Owl Rock](/adventures/owl-rock), [often](https://owls.example.org).', there)).toEqual([
    { text: 'I climb ', href: null }, { text: 'Owl Rock', href: '/adventures/owl-rock' }, { text: ', ', href: null }, { text: 'often', href: 'https://owls.example.org' }, { text: '.', href: null },
  ]);
  expect(saidIn('No link [here] (or here).', there)).toEqual([{ text: 'No link [here] (or here).', href: null }]);
});

it('leaves the words of a page that is not on the site as words', () => {
  expect(saidIn('I climb [Goose Peak](/adventures/goose-peak).', there)).toEqual([{ text: 'I climb ', href: null }, { text: 'Goose Peak', href: null }, { text: '.', href: null }]);
  expect(leads('/adventures/owl-rock', { adventures: undefined })).toBe(false);
  expect([leads('/gear/weekend'), leads('/gear/weekend#watch'), leads('/gear/week')]).toEqual([true, true, false]);
  expect([leads('/gear#bikes'), leads('/gear#bikes', { kits: [list, bike] })]).toEqual([false, true]);
  expect([leads('/#projects'), leads('/#projects', { parts: { ...NOTHING, projects: true } })]).toEqual([false, true]);
  const lakes = { publicLakes: { title: 'Lakes', text: null, lakes: [{}] }, publicLakePages: [{ slug: 'around-mirror-lake' }] } as unknown as Answers['lakes'];
  expect([leads('/lakes'), leads('/adventures/around-mirror-lake')]).toEqual([false, false]);
  expect([leads('/lakes', { lakes }), leads('/adventures/around-mirror-lake', { lakes })]).toEqual([true, true]);
  expect(leads('/lakes', { lakes: { ...lakes, publicLakes: null } })).toBe(false);
  expect([leads('/nowhere'), leads('http://owls.example.org'), leads('javascript:alert')]).toEqual([false, false, false]);
});
