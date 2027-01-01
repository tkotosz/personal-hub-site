import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { TEXTS } from '../content/site.ts';
import { publicApi } from './api.ts';
import { readFiles } from './files.ts';
import { metrics } from './metrics.ts';
import { readOperations } from './operations.ts';
import { settingsFrom } from './settings.ts';
import { createSite } from './site.ts';

/** The server of the image: hands out the built app and what each page says about itself. */
const folder = (name: string) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const log = (message: string, more = {}) => { console.log(JSON.stringify({ service: 'site', level: 'info', message, ...more })); };

const { apiUrl, siteUrl, isIndexed, port } = settingsFrom(process.env);
const counts = metrics();
const template = readFileSync(`${folder('dist')}/index.html`, 'utf8');
const server = createServer(
  createSite({
    siteUrl,
    isIndexed,
    texts: TEXTS,
    ask: publicApi({ url: apiUrl, operations: readOperations(folder('operations')), onAsked: counts.asked }),
    files: readFiles(folder('dist')),
    template: () => template,
    metrics: counts,
  }),
);
server.listen(port, () => log('The site is up', { port, siteUrl, isIndexed }));

// Docker's way to say stop: what is being answered is finished first.
process.on('SIGTERM', () => {
  log('The site stops');
  server.close(() => process.exit(0));
  server.closeIdleConnections();
});
