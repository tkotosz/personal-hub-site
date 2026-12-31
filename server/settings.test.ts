import { expect, it } from 'vitest';
import { settingsFrom } from './settings.ts';

const GOOD = { PUBLIC_API_URL: 'http://api.test/graphql', SITE_URL: 'https://site.test/' };

it('reads the settings', () => {
  expect(settingsFrom(GOOD)).toEqual({ apiUrl: 'http://api.test/graphql', siteUrl: 'https://site.test', isIndexed: false, port: 8080 });
  expect(settingsFrom({ ...GOOD, INDEXED: 'true', PORT: '9000' })).toMatchObject({ isIndexed: true, port: 9000 });
});

it('does not start with wrong ones', () => {
  expect(() => settingsFrom({ ...GOOD, SITE_URL: undefined })).toThrow('SITE_URL');
  expect(() => settingsFrom({ ...GOOD, PUBLIC_API_URL: 'gateway/graphql' })).toThrow('PUBLIC_API_URL');
  expect(() => settingsFrom({ ...GOOD, SITE_URL: 'ftp://site.test' })).toThrow('SITE_URL');
  expect(() => settingsFrom({ ...GOOD, PORT: 'x' })).toThrow('PORT');
});
