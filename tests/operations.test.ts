import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildSchema, getNamedType, isListType, isNonNullType, isObjectType, Kind, Lexer, parse, Source, validate, type DocumentNode, type GraphQLField, type GraphQLObjectType, type SelectionSetNode } from 'graphql';
import { describe, expect, it } from 'vitest';
import { readOperations } from '../server/operations.ts';

/** The saved queries against the public schema, and by the limits of the gateway (personal-hub's platform/gateways/public). */
const LIMITS = { cost: 5000, listSize: 100, depth: 10, tokens: 1000 };
const schema = buildSchema(readFileSync('schema/public.graphql', 'utf8'), { assumeValidSDL: true });
const operations = readOperations('operations');

/** How many the gateway counts for a list: what @listSize says, else its own guess. */
function sizeOf(field: GraphQLField<unknown, unknown>): number {
  const type = isNonNullType(field.type) ? field.type.ofType : field.type;
  if (!isListType(type)) return 1;
  const said = field.astNode?.directives?.find((d) => d.name.value === 'listSize')?.arguments?.find((a) => a.name.value === 'assumedSize')?.value;
  return said?.kind === Kind.INT ? Number(said.value) : LIMITS.listSize;
}

/** Each object costs 1, times the sizes of the lists around it. */
function measured(document: DocumentNode): { cost: number; depth: number } {
  const fragments = new Map(document.definitions.flatMap((d) => (d.kind === Kind.FRAGMENT_DEFINITION ? [[d.name.value, d.selectionSet]] : [])));
  const of = (set: SelectionSetNode, type: GraphQLObjectType): { cost: number; depth: number } =>
    set.selections.reduce((sum, selection) => {
      if (selection.kind !== Kind.FIELD) {
        const inside = of(selection.kind === Kind.INLINE_FRAGMENT ? selection.selectionSet : fragments.get(selection.name.value)!, type);
        return { cost: sum.cost + inside.cost, depth: Math.max(sum.depth, inside.depth) };
      }
      const field = type.getFields()[selection.name.value];
      const inner = getNamedType(field.type);
      if (!isObjectType(inner)) return { ...sum, depth: Math.max(sum.depth, 1) };
      const inside = of(selection.selectionSet!, inner);
      return { cost: sum.cost + sizeOf(field) * (1 + inside.cost), depth: Math.max(sum.depth, 1 + inside.depth) };
    }, { cost: 0, depth: 0 });
  const operation = document.definitions.find((d) => d.kind === Kind.OPERATION_DEFINITION)!;
  return of(operation.selectionSet, schema.getQueryType()!);
}

function tokensOf(text: string): number {
  const lexer = new Lexer(new Source(text));
  let count = 0;
  while (lexer.advance().kind !== '<EOF>') count++;
  return count;
}

describe.each(Object.entries(operations))('%s', (_, { id, text }) => {
  const document = parse(text);

  it('is one query the public schema knows', () => {
    expect(validate(schema, document)).toEqual([]);
    expect(document.definitions.filter((d) => d.kind === Kind.OPERATION_DEFINITION).map((d) => d.operation)).toEqual(['query']);
  });

  it('is within the limits of the gateway', () => {
    const { cost, depth } = measured(document);
    expect(cost).toBeLessThanOrEqual(LIMITS.cost);
    expect(depth).toBeLessThanOrEqual(LIMITS.depth);
    expect(tokensOf(text)).toBeLessThanOrEqual(LIMITS.tokens);
  });

  it('has the hash of its text as its id', () => {
    expect(id).toBe(createHash('sha256').update(text).digest('hex'));
  });
});

it('counts what a trail costs', () => {
  // 1 trail, its source, 3 for its cover, 40 stages of 5 parts, 250 stamps, 60 outings of 10 towns, 5 summits and 10 photos (4 each)
  expect(measured(parse(operations.trail.text)).cost).toBe(1 + 1 + 3 + 40 * 6 + 250 + 60 * (1 + 10 + 5 + 40));
});

it('counts what lakes cost', () => {
  // 20 lakes with their sums; 3 pages with their sums and covers (2); a page with its sums, cover (3) and 40 laps of 10 photos (3 each)
  expect(measured(parse(operations.lakes.text)).cost).toBe(1 + 20 * 2 + 3 * (1 + 1 + 2));
  expect(measured(parse(operations.lake.text)).cost).toBe(1 + 1 + 3 + 40 * (1 + 10 * 3));
});

it('counts what a kit costs', () => {
  // what it describes with its weight, picture and 10 other kits; 30 facts; 6 sums; 30 groups of 6 sums and 10 lines (3 each); 30 bags of 6 sums; 2 photos of 30 outlines
  const head = 1 + (1 + 1 + 1 + 10) + 30 + 6;
  expect(measured(parse(operations.kit.text)).cost).toBe(head + 30 * (1 + 6 + 10 * 3) + 30 * (1 + 6) + 2 * (1 + 1 + 30));
  expect(measured(parse(operations.kits.text)).cost).toBe(20 * (head + 2 * (1 + 1)));
});

it('every query is one the site asks', () => {
  expect(Object.keys(operations)).toEqual(['address', 'adventures', 'countries', 'head', 'kit', 'kits', 'lake', 'lakes', 'numbers', 'places', 'plans', 'routes', 'trail', 'trip']);
});
