import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';
import { buildSchema, graphql } from 'graphql';
import type { Operation } from '../server/operations.ts';
import type { LakePage, Trail, Trip } from '../shared/answers.ts';
import { mockData, type MockData } from './data.ts';
import { mockKits } from './gear.ts';
import { pictureSvg } from './world.ts';

/**
 * The public API with invented data: saved queries only, by GET, as the real one answers them. Every query runs against
 * schema/public.graphql, so one the real API would refuse is refused here too.
 */
export const SCENARIOS = {
  full: 'everything there is',
  empty: 'nothing is on the site yet, not even a word of its owner, and the map is not shown',
  lakes: 'everything there is, but no page of a lake',
  lake: 'everything there is, but not the list of lakes',
  noLakes: 'everything there is, but nothing of lakes',
  one: 'one finished trip, without the places on the map, the gear and a word of its owner',
  down: 'the API gives no answer',
};
export type Scenario = keyof typeof SCENARIOS;
export const isScenario = (name: string | undefined): name is Scenario => name !== undefined && Object.hasOwn(SCENARIOS, name);

/** What plays of every video: a light that crosses a bay, drawn with ffmpeg. The tests' browser plays no H.264, so it is no MP4 file here. */
const CLIP = readFileSync(fileURLToPath(new URL('./clip.webm', import.meta.url)));

const schema = buildSchema(readFileSync(fileURLToPath(new URL('../schema/public.graphql', import.meta.url)), 'utf8'), { assumeValidSDL: true });

/** The picture of a link to it. */
const withPreview = <T extends Trip | Trail | LakePage>(it: T | undefined) => (it === undefined ? null : { ...it, preview: it.cover?.picture.small.replace(/small$/, 'preview') ?? null });

/** With the words of its owner. */
export const isWritten = (scenario: Scenario): boolean => scenario === 'down' || isFull(scenario);
const isFull = (scenario: Scenario): boolean => ['full', 'lakes', 'lake', 'noLakes'].includes(scenario);

function rootOf(data: MockData, { kits, moved }: ReturnType<typeof mockKits>, scenario: Scenario) {
  const adventures = isFull(scenario) ? data.adventures : scenario === 'one' ? data.adventures.filter((a) => a.slug === 'copper-kettle-way-2026') : [];
  const lakePages = scenario === 'full' || scenario === 'lake' ? [data.lakes.page] : [];
  const listed = { ...data.lakes.list, lakes: data.lakes.list.lakes.map((l) => ({ ...l, pageSlug: lakePages.find((p) => p.slug === l.pageSlug)?.slug ?? null })) };
  const isHere = (slug: string) => adventures.some((a) => a.slug === slug);
  return {
    publicAdventures: adventures,
    publicPlans: isFull(scenario) ? data.plans : [],
    publicAddress({ slug }: { slug: string }) {
      const now = data.moved[slug] ?? (slug === data.lakes.moved ? data.lakes.page.slug : slug);
      return adventures.find((a) => a.slug === now) ?? lakePages.map((p) => ({ slug: p.slug, kind: 'LAKE' })).find((p) => p.slug === now) ?? null;
    },
    publicTrip: ({ slug }: { slug: string }) => (isHere(slug) ? withPreview(data.trips.find((t) => t.slug === slug)) : null),
    publicTrail: ({ slug }: { slug: string }) => (isHere(slug) ? withPreview(data.trails.find((t) => t.slug === slug)) : null),
    publicLakes: scenario === 'full' || scenario === 'lakes' ? listed : null,
    publicLakePages: lakePages.map(withPreview),
    publicLakePage: ({ slug }: { slug: string }) => withPreview(lakePages.find((p) => p.slug === slug)),
    publicPlaces: isFull(scenario) ? data.places : null,
    publicRoutes: isFull(scenario) ? data.routes : null,
    publicKits: isFull(scenario) ? kits : [],
    publicKit: ({ slug }: { slug: string }) => (isFull(scenario) ? (kits.find((k) => k.slug === (moved[slug] ?? slug)) ?? null) : null),
  };
}

export function mockApi(operations: Record<string, Operation>, origin: string) {
  const texts = new Map(Object.values(operations).map(({ id, text }) => [id, text]));
  const data = mockData(origin);
  const gear = mockKits(origin);

  return {
    async answer(url: URL, scenario: Scenario, response: ServerResponse): Promise<void> {
      const send = (status: number, body: unknown) => {
        const isGood = status === 200 && (body as { errors?: unknown }).errors === undefined;
        response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': isGood ? 'public, max-age=60' : 'no-store' }).end(JSON.stringify(body));
      };
      if (scenario === 'down') return send(503, { errors: [{ message: 'made-up failure' }] });
      const source = texts.get(url.searchParams.get('documentId') ?? '');
      if (source === undefined) return send(404, { errors: [{ message: 'PersistedQueryNotFound' }] });
      send(200, await graphql({ schema, source, rootValue: rootOf(data, gear, scenario), variableValues: JSON.parse(url.searchParams.get('variables') ?? '{}') }));
    },

    /** False: this is not the address of a picture or a clip. */
    picture(request: IncomingMessage, response: ServerResponse): boolean {
      if (/^\/pictures\/[0-9a-f]{32}\/clip$/.test(request.url ?? '')) {
        sendClip(request, response);
        return true;
      }
      const [, name, size] = /^\/(?:pictures|gear)\/([0-9a-f]{32})\/(small|large)$/.exec(request.url ?? '') ?? [];
      if (name === undefined) return false;
      const side = size === 'small' ? 400 : 1600;
      const drawn = gear.drawings.get(name);
      const isTall = data.adventures.some((a) => a.cover?.small.includes(name) === true && a.cover.width! < a.cover.height!);
      response.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=300' }).end(drawn ?? (isTall ? pictureSvg(name, side * 0.75, side) : pictureSvg(name, side, side * 0.75)));
      return true;
    },
  };
}

/** The whole clip, or the part of it that is asked for. */
function sendClip(request: IncomingMessage, response: ServerResponse): void {
  const headers = { 'Content-Type': 'video/webm', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=300' };
  const [, first, last] = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '') ?? [];
  if (first === undefined) return void response.writeHead(200, { ...headers, 'Content-Length': CLIP.length }).end(CLIP);
  const end = Math.min(CLIP.length, last ? Number(last) + 1 : CLIP.length);
  response.writeHead(206, { ...headers, 'Content-Range': `bytes ${first}-${end - 1}/${CLIP.length}`, 'Content-Length': end - Number(first) }).end(CLIP.subarray(Number(first), end));
}
