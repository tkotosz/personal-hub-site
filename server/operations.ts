import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Operation = { id: string; text: string };

/**
 * The saved queries of a folder by name. The public API runs only queries it has been given before and knows them by the
 * sha256 of the file, so the id is made from its exact bytes.
 */
export function readOperations(folder: string): Record<string, Operation> {
  const names = readdirSync(folder).filter((file) => file.endsWith('.graphql')).sort();
  return Object.fromEntries(
    names.map((file) => {
      const bytes = readFileSync(join(folder, file));
      return [file.slice(0, -'.graphql'.length), { id: createHash('sha256').update(bytes).digest('hex'), text: bytes.toString('utf8') }];
    }),
  );
}
