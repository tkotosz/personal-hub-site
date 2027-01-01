import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('has nothing where the owner has not written yet: a text that only stands in for one would be read as theirs', () => {
  const lines = readFileSync('content/site.ts', 'utf8').split('\n');
  const open = lines.flatMap((line, i) => (line.includes('TODO(owner)') ? [lines[i + 1]] : []));
  for (const line of open) expect(line).toMatch(/^ +\w+: (null|\[\]),$/);
});
