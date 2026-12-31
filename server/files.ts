import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

const TYPES: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  // MapLibre's worker is one, and a browser refuses a worker that is not JavaScript
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

export type File = { body: Buffer; type: string; cache: string };

/**
 * The built files by address, read once: only what was built can be asked for, whatever an address looks like. Those in
 * /assets/ have a hash in their name, so a browser may keep them for good.
 */
export function readFiles(folder: string): Map<string, File> {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && entry.name !== 'index.html');
  return new Map(
    files.map((entry) => {
      const path = join(entry.parentPath, entry.name);
      const address = `/${relative(folder, path).split(sep).join('/')}`;
      const cache = address.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=86400';
      return [address, { body: readFileSync(path), type: TYPES[extname(entry.name)] ?? 'application/octet-stream', cache: address.endsWith('.webmanifest') ? 'no-cache' : cache }];
    }),
  );
}
