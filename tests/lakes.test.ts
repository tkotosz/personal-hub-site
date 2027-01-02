import type { ServerResponse } from 'node:http';
import { describe, expect, it } from 'vitest';
import { mockApi, type Scenario } from '../mock/api.ts';
import { readOperations } from '../server/operations.ts';
import type { Answers, OperationName } from '../shared/answers.ts';

/** The invented lakes, as the saved queries get them. */
const operations = readOperations('operations');
const api = mockApi(operations, 'https://site.test');

async function ask<Name extends OperationName>(scenario: Scenario, name: Name, variables: Record<string, string> = {}): Promise<Answers[Name]> {
  let body = '';
  const response = { writeHead: () => response, end: (text: string) => void (body = text) };
  const query = new URLSearchParams({ documentId: operations[name].id, variables: JSON.stringify(variables) });
  await api.answer(new URL(`https://site.test/graphql?${query}`), scenario, response as unknown as ServerResponse);
  const { data, errors } = JSON.parse(body);
  expect(errors).toBeUndefined();
  return data;
}
const SLUG = 'around-mirror-lake';

describe('the lakes of the mock', () => {
  it('has the list, the longest loop first, and a page', async () => {
    const { publicLakes, publicLakePages } = await ask('full', 'lakes');
    expect(publicLakes!.lakes.map((l) => [l.name, l.sums.count])).toEqual([
      ['Mirror Lake', 9], ['Lantern Lake', 1], ['Umbrella Water', 0], ['Kettle Pond', 2], ['Three Geese Reservoir', 0], ['Fog Mere', 1], ['Marmalade Lake', 0], ['Quince Pond', 0],
    ]);
    expect(publicLakes!.lakes.filter((l) => l.pageSlug !== null).map((l) => l.pageSlug)).toEqual([SLUG]);
    expect(publicLakePages.map((p) => [p.slug, p.name])).toEqual([[SLUG, 'Around Mirror Lake']]);
    expect(publicLakePages[0].preview).toMatch(/\/preview$/);
    expect(publicLakes!.lakes[0].way).toEqual(publicLakePages[0].way);
  });

  it('has each of the two without the other, and neither', async () => {
    const list = await ask('lakes', 'lakes');
    expect([list.publicLakes?.lakes[0].pageSlug, list.publicLakePages]).toEqual([null, []]);
    const page = await ask('lake', 'lakes');
    expect([page.publicLakes, page.publicLakePages.length]).toEqual([null, 1]);
    for (const scenario of ['noLakes', 'one', 'empty'] as const) expect(await ask(scenario, 'lakes')).toEqual({ publicLakes: null, publicLakePages: [] });
  });

  it('answers the page, its header and both its addresses', async () => {
    const { publicLakePage } = await ask('full', 'lake', { slug: SLUG });
    const { laps, sums } = publicLakePage!;
    expect([laps.length, laps[0].dayCount, laps.filter((l) => l.rideMeters !== null).length]).toEqual([9, 5, 1]);
    expect(laps.filter((l) => l.isFastest).map((l) => [l.from, l.durationSeconds])).toEqual([['2025-06-07', sums.fastestSeconds]]);
    expect(laps.find((l) => l.notFastestBecause !== null)!.durationSeconds).toBeLessThan(sums.fastestSeconds!);
    const head = await ask('full', 'head', { slug: SLUG });
    expect(head).toMatchObject({ publicAddress: { slug: SLUG, kind: 'LAKE' }, publicTrip: null, publicTrail: null, publicLakePage: { name: 'Around Mirror Lake', sums: { count: 9 } } });
    expect(head.publicLakePage!.preview).toMatch(/\/preview$/);
    expect((await ask('full', 'address', { slug: 'laps-of-mirror-lake' })).publicAddress).toEqual({ slug: SLUG, kind: 'LAKE' });
    expect((await ask('lakes', 'address', { slug: SLUG })).publicAddress).toBeNull();
    expect((await ask('lakes', 'lake', { slug: SLUG })).publicLakePage).toBeNull();
  });
});
