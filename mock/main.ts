import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer as createVite } from 'vite';
import { publicApi } from '../server/api.ts';
import { readFiles } from '../server/files.ts';
import { metrics } from '../server/metrics.ts';
import { readOperations } from '../server/operations.ts';
import { createSite } from '../server/site.ts';
import { isScenario, mockApi, SCENARIOS, type Scenario } from './api.ts';
import { UNWRITTEN, WRITTEN } from './texts.ts';

/**
 * The site on an invented API, no platform needed: the site's own server, with the API and its pictures on the same address, as
 * the proxy has them. With `--built` it hands out the built app as the image does (the browser tests); without it Vite serves
 * the sources, with hot reload.
 *
 * What the API answers is chosen by `?mock=<scenario>` (see SCENARIOS), kept in a cookie. `INDEXED` is as in the image.
 */
const port = Number(process.env.PORT ?? 5197);
const origin = `http://localhost:${port}`;
const root = fileURLToPath(new URL('..', import.meta.url));
const isBuilt = process.argv.includes('--built');

const operations = readOperations(`${root}/operations`);
const api = mockApi(operations, origin);
const server = createServer();
const vite = isBuilt ? null : await createVite({ root, appType: 'custom', server: { middlewareMode: true, hmr: { server } } });
const index = () => readFileSync(`${root}/${isBuilt ? 'dist/' : ''}index.html`, 'utf8');

const siteOf = (scenario: Scenario) =>
  createSite({
    siteUrl: origin,
    isIndexed: process.env.INDEXED === 'true',
    texts: scenario === 'full' || scenario === 'down' ? WRITTEN : UNWRITTEN,
    ask: publicApi({ url: `http://127.0.0.1:${port}/mock-api/${scenario}`, operations }),
    files: isBuilt ? readFiles(`${root}/dist`) : new Map(),
    template: (path) => (vite === null ? index() : vite.transformIndexHtml(path, index())),
    metrics: metrics(),
    // Vite writes a script into the page
    hasPolicy: isBuilt,
  });
const sites = Object.fromEntries(Object.keys(SCENARIOS).map((name) => [name, siteOf(name as Scenario)])) as Record<Scenario, ReturnType<typeof siteOf>>;

server.on('request', (request, response) => {
  const url = new URL(request.url ?? '/', origin);
  const chosen = url.searchParams.get('mock') ?? undefined;
  if (isScenario(chosen)) {
    response.writeHead(302, { Location: url.pathname, 'Set-Cookie': `mock=${chosen}; Path=/` }).end();
    return;
  }
  const cookie = /(?:^|; )mock=(\w+)/.exec(request.headers.cookie ?? '')?.[1];
  const scenario = isScenario(cookie) ? cookie : 'full';
  const asked = /^\/mock-api\/(\w+)$/.exec(url.pathname)?.[1];
  if (isScenario(asked)) return void api.answer(url, asked, response);
  if (url.pathname === '/graphql') return void api.answer(url, scenario, response);
  if (api.picture(request, response)) return;
  if (vite === null) return void sites[scenario](request, response);
  vite.middlewares(request, response, () => void sites[scenario](request, response));
});
server.listen(port, () => console.log(`The site on invented data: ${origin}\nOther data: ${Object.entries(SCENARIOS).map(([name, text]) => `\n  ${origin}/?mock=${name}  ${text}`).join('')}`));
process.on('SIGTERM', () => process.exit(0));
