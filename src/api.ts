import { useEffect, useReducer, useState } from 'react';
import ids from 'virtual:operations';
import type { Answers, OperationName } from '../shared/answers.ts';

/**
 * The public API, on the site's own address. Questions go by GET with the id of a saved query, so the browser and the proxy can
 * keep the answers a while. An answer is kept for the visit too: the way back to a page shows it at once.
 */
type Variables = Record<string, string>;
const NONE: Variables = {};
const PATIENCE_MS = 15_000;
/** An older answer is still shown, and asked for again meanwhile. */
const FRESH_MS = 5 * 60_000;

const kept = new Map<string, { at: number; data: unknown }>();
const running = new Map<string, Promise<unknown>>();
const keyOf = (name: OperationName, variables: Variables) => JSON.stringify([name, variables]);

/** What the server has put into the page is not asked for again. */
export function keep<Name extends OperationName>(name: Name, variables: Variables, data: Answers[Name]): void {
  kept.set(keyOf(name, variables), { at: Date.now(), data });
}

/** An answer that is here already, without asking for it. */
export const known = <Name extends OperationName>(name: Name, variables: Variables = NONE): Answers[Name] | undefined => kept.get(keyOf(name, variables))?.data as Answers[Name] | undefined;

async function fetched(name: OperationName, variables: Variables): Promise<unknown> {
  const response = await fetch(`/graphql?${new URLSearchParams({ documentId: ids[name], variables: JSON.stringify(variables) })}`, {
    headers: { accept: 'application/graphql-response+json, application/json' },
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  const { data, errors } = (await response.json()) as { data?: unknown; errors?: { message: string }[] };
  if (!response.ok || errors !== undefined || data === undefined || data === null) throw new Error(errors?.[0]?.message ?? `status ${response.status}`);
  return data;
}

function ask(name: OperationName, variables: Variables): Promise<unknown> {
  const key = keyOf(name, variables);
  const already = running.get(key);
  if (already !== undefined) return already;
  const question = fetched(name, variables).then((data) => { kept.set(key, { at: Date.now(), data }); }).finally(() => { running.delete(key); });
  running.set(key, question);
  return question;
}

export type Asked<T> = { state: 'waiting'; data?: undefined } | { state: 'failed'; data?: undefined; retry: () => void } | { state: 'here'; data: T };

/** The answer of a saved query, asked for when it is not there yet. Null as its name: not now. */
export function useAsked<Name extends OperationName>(name: Name | null, variables: Variables = NONE): Asked<Answers[Name]> {
  const key = name === null ? null : keyOf(name, variables);
  const [failed, setFailed] = useState<string | null>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (name === null || key === null || failed === key) return;
    const before = kept.get(key);
    if (before !== undefined && Date.now() - before.at < FRESH_MS) return;
    let isGone = false;
    ask(name, variables).then(
      () => { if (!isGone) redraw(); },
      () => { if (!isGone && !kept.has(key)) setFailed(key); },
    );
    return () => { isGone = true; };
    // the variables are in the key
  }, [name, key, failed]);

  const here = key === null ? undefined : kept.get(key);
  if (here !== undefined) return { state: 'here', data: here.data as Answers[Name] };
  if (key !== null && failed === key) return { state: 'failed', retry: () => setFailed(null) };
  return { state: 'waiting' };
}
