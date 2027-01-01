/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { readOperations } from './server/operations.ts';

/** `virtual:operations`: the id of each saved query by its name. Their text is not in the app: the public API has it already. */
const operationIds = (): Plugin => {
  const [name, resolved] = ['virtual:operations', '\0virtual:operations'];
  return {
    name: 'operation-ids',
    resolveId: (id) => (id === name ? resolved : undefined),
    load(id) {
      if (id !== resolved) return undefined;
      const ids = Object.entries(readOperations(fileURLToPath(new URL('operations', import.meta.url)))).map(([operation, { id: hash }]) => [operation, hash]);
      return `export default ${JSON.stringify(Object.fromEntries(ids))}`;
    },
  };
};

export default defineConfig({
  plugins: [react(), operationIds()],
  // A small picture inside a file would need a looser security policy; here none is worth it.
  // MapLibre is as large as it is, and only loaded with the map: no warning for it.
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 },
  test: { include: ['{src,shared,server,tests,mock}/**/*.test.{ts,tsx}'] },
});
