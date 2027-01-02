# personal-hub-site

The public site of a personal-hub: its owner's adventures on a map, a page for each trip and trail, the lakes they ride around, their gear, projects and about. A React
app and a small Node server that hands it out. What it shows it reads from the hub's public GraphQL API, which has only what the
owner put on the site.

```sh
make mock     # the site on http://localhost:5197 with invented data (no platform needed)
make check    # TypeScript, unit tests, browser tests, the image
```

Without Docker: `npm ci && npm run mock`. See `AGENTS.md` and `docs/architecture.md`.

## What to change for another owner

The texts are in `content/`: name, intro, projects and about in `site.ts`, whose data it is in `sources.ts`. Words in the About text can lead somewhere, as `[words](/adventures/some-trip)`; until that page is on the site they are only words (`shared/said.ts`). A text that is not written yet (`null`, or an empty list) is left out with its heading and its item in the menu. `public/manifest.webmanifest` has the name once more (a test compares them), `public/icons/` the icon.

A release publishes the image on Docker Hub: its name (`IMAGE`) and the user who signs in (`username`) are in `.github/workflows/release.yml`, and that user's access token is the repository's secret `DOCKERHUB_TOKEN`.

## The image

`tkotosz/personal-hub-site:X.Y.Z`, published by the release `vX.Y.Z`. HTTP on port 8080, as the user `node`; it writes nothing.

| Setting | What it is |
|---|---|
| `PUBLIC_API_URL` | The public GraphQL API as the server reaches it, such as `http://gateway-public:4000/graphql`. Required |
| `SITE_URL` | The site's own address, such as `https://example.org`. Required |
| `INDEXED` | `true` lets search engines in, and `robots.txt` names the sitemap. Anything else: `X-Robots-Tag: noindex` on every answer of this image, and no sitemap. `robots.txt` lets crawlers in either way: one that is kept out never reads the `noindex` |
| `PORT` | The port, 8080 when it is not set |

Whoever runs it leads these to it, on the address of `SITE_URL`:

| Path | Where |
|---|---|
| `/graphql` | the public GraphQL API, for the app in the browser |
| `/pictures/…` | the service `trips`, which has the pictures of adventures and the clips of their videos (`/pictures/<name>/clip`, asked for in parts) |
| `/gear/<32 hexadecimal characters>/small` and `/large` | the service `inventory`, which has the pictures of kits. `/gear` and `/gear/<name>` are pages of this image |
| everything else | this image. It does not compress, and does not limit how often a visitor asks: that is for the proxy |

**Search engines:** this image can only say `noindex` on its own answers. Those of `/graphql`, `/pictures/…` and the pictures of kits come from other
services, so until the opening whoever runs it has the proxy add the header to every answer of the address, and takes it away when `INDEXED` becomes `true`.

`/health` says that the server runs and never asks the API. `/metrics` answers only without `X-Forwarded-For`, so not to a visitor
who came through a proxy.

**The saved queries** are in `/app/operations/*.graphql`. The public API runs only queries it was given before: they have to be
there, byte for byte, before a version of this image is used.
