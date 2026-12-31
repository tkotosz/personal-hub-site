import { randomUUID } from 'node:crypto';
import type { Answers, OperationName } from '../shared/answers.ts';
import type { Operation } from './operations.ts';

/** `refused`: not asked, as too much was being asked already. */
export type Outcome = 'answered' | 'failed' | 'refused';
export type ApiSettings = {
  url: string;
  operations: Record<string, Operation>;
  /** A page waits no longer than this for the API. */
  timeoutMs?: number;
  /** How long an answer is used again. Short: what the owner takes off has to be gone within a minute. */
  keepMs?: number;
  onAsked?: (operation: OperationName, outcome: Outcome) => void;
};
/** Undefined when the API gives no answer, or not in time. */
export type Ask = <Name extends OperationName>(name: Name, variables?: Record<string, string>) => Promise<Answers[Name] | undefined>;

/** Many visitors at once ask the API once. A missing answer is kept a moment too, so that not everyone waits for it. */
const KEEP_FAILURE_MS = 3_000;
/** Whoever makes up addresses must not fill the memory with them, nor keep the hub busy: more at once get no answer. */
const MOST_KEPT = 200;
const MOST_AT_ONCE = 10;

/** Asks the public API for saved queries by GET, as the app in the browser does. */
export function publicApi({ url, operations, timeoutMs = 2_000, keepMs = 30_000, onAsked = () => {} }: ApiSettings): Ask {
  type Kept = Map<string, { until: number; answer: Promise<unknown> }>;
  /** What every page needs, apart from the answers about one address: made-up addresses must not push it out. */
  const general: Kept = new Map();
  const byAddress: Kept = new Map();
  let running = 0;

  async function fetched(name: OperationName, variables: Record<string, string>): Promise<unknown> {
    const correlationId = randomUUID();
    try {
      const address = new URL(url);
      address.searchParams.set('documentId', operations[name].id);
      address.searchParams.set('variables', JSON.stringify(variables));
      const response = await fetch(address, {
        headers: { accept: 'application/graphql-response+json, application/json', 'x-correlation-id': correlationId },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const { data, errors } = (await response.json()) as { data?: unknown; errors?: { message: string }[] };
      if (!response.ok || errors !== undefined || data === undefined || data === null) throw new Error(errors?.[0]?.message ?? `status ${response.status}`);
      onAsked(name, 'answered');
      return data;
    } catch (error) {
      onAsked(name, 'failed');
      console.log(JSON.stringify({ service: 'site', level: 'warning', message: 'The public API gave no answer', operation: name, problem: String(error), correlationId }));
      return undefined;
    }
  }

  return ((name: OperationName, variables: Record<string, string> = {}) => {
    const isGeneral = Object.keys(variables).length === 0;
    const kept = isGeneral ? general : byAddress;
    const key = JSON.stringify([name, variables]);
    const known = kept.get(key);
    if (known !== undefined && known.until > Date.now()) return known.answer;
    if (!isGeneral) {
      if (running >= MOST_AT_ONCE) {
        onAsked(name, 'refused');
        return Promise.resolve(undefined);
      }
      running++;
    }
    const entry = { until: Date.now() + timeoutMs + keepMs, answer: fetched(name, variables) };
    void entry.answer.then((answer) => {
      entry.until = Date.now() + (answer === undefined ? KEEP_FAILURE_MS : keepMs);
      if (!isGeneral) running--;
    });
    kept.delete(key);
    kept.set(key, entry);
    // the oldest one goes: a Map keeps the order things were put in
    if (kept.size > MOST_KEPT) kept.delete(kept.keys().next().value!);
    return entry.answer;
  }) as Ask;
}
