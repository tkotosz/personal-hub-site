import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SITE } from '../content/site.ts';
import { SOURCES } from '../content/sources.ts';

it('has nothing where the owner has not written yet: a text that only stands in for one would be read as theirs', () => {
  const lines = readFileSync('content/site.ts', 'utf8').split('\n');
  const open = lines.flatMap((line, i) => (line.includes('TODO(owner)') ? [lines[i + 1]] : []));
  for (const line of open) expect(line).toMatch(/^ +\w+: (null|\[\]),$/);
});

it('says of the owner no more in the manifest than the name, which is the one in content/', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
  expect(manifest.name).toBe(SITE.name);
  // a text there would be a second intro, and the owner would not know of it
  expect(manifest).not.toHaveProperty('description');
});

it('has the name of the owner nowhere in code or tests, so that another one only changes content/', () => {
  const files = ['server', 'shared', 'src', 'mock', 'tests'].flatMap((folder) =>
    readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`));
  expect(files.filter((file) => readFileSync(file, 'utf8').includes(SITE.name))).toEqual([]);
});

it('says what was changed of the data whose license asks for it, and links to that license', () => {
  const asking = SOURCES.filter((s) => /ODbL|CC BY/.test(s.text));
  expect(asking.map((s) => s.name)).toEqual(['OpenStreetMap', 'Open-Meteo']);
  for (const { text, name, license } of asking) {
    expect(text, name).toContain('What was changed: ');
    expect(license?.href, name).toMatch(/^https:\/\//);
  }
});
