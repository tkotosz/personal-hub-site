# Architecture

```
browser ── the site's address ── proxy ─┬─ /graphql     → the public GraphQL API (saved queries only, by GET)
                                        ├─ /pictures/…  → trips
                                        └─ the rest     → this server ── inside the hub ── the public GraphQL API
```

The site has no data of its own and no login. The public API has only what the owner put on the site, so nothing here decides what
may be seen.

## The server

Node's own `http`, no package (`server/`). It reads the built files once at its start and answers only those by address, so no path can
lead elsewhere. A request for a page:

1. `pageOf` (`shared/pages.ts`) says which page an address is; the app uses the same.
2. It asks the public API: for an adventure `head`, for every other page `adventures` and `numbers`. An answer is used again for 30
   seconds, a missing one for 3, so many visitors at once ask once, and what the owner takes off is gone within a minute.
   No more than 10 questions about addresses run at once, and their answers are kept apart from the others: whoever makes up
   addresses neither keeps the hub busy nor makes the home page ask again. How often one visitor may ask is for the proxy to limit.
3. It puts into `index.html`: title, description, `og:` tags; the menu and the first texts as plain HTML; and what it knows as JSON
   (`PageData`), with which the app starts instead of asking again.

| What | Answer |
|---|---|
| An adventure | 200 with its name, text and cover in the header |
| An address it had before | 301 to the present one, kept for 5 minutes only: an adventure can get an old name back |
| Nothing there, or taken off | 404 with the page "Not found" |
| `/map` with nothing to show | 404 |
| No answer from the API in 2 seconds | the page with the general title; the app asks for itself. An adventure's has the status 503, so that a search engine comes back instead of keeping that title |

**Search engines** stay away until `INDEXED` is `true`: `noindex` on every answer, and `robots.txt`. After that there is `sitemap.xml`;
while the API gives no answer it is a 503, as a list without the adventures would say that they are gone.

**Files** in `/assets/` have a hash in their name and are kept for good; HTML is asked for every time. A file of an earlier version
is a 404; the page that wanted it offers to load itself anew.

**The policy** (`POLICY` in `server/site.ts`): scripts, pictures and answers from the site's own address only, and the map's background
from the address in `content/site.ts`.

**Metrics:** `site_requests_total` by kind of page and status (never by address), `site_request_duration_seconds`,
`site_api_questions_total` by query and outcome (`refused`: too many at once), `site_memory_bytes`. Logs are JSON lines: start, stop, and what went wrong. Visitors
are not logged.

Turned down: drawing React on the server. Only the menu, the name and the first texts have to be there early, and they are a few lines.

## The app

React, no router and no data library. `src/router.tsx` has the address and links, `src/api.ts` the questions: by GET with the id of a saved
query, so that the browser and the proxy can keep an answer; what was asked for once is there at once on the way back.

**Saved queries:** `operations/<name>.graphql`. The id is the sha256 of the file. The build puts only the ids into the app
(`virtual:operations`, `vite.config.ts`), the server reads the files. personal-hub takes them out of the image.

**What loads when:** the first download has the home page and the plain map (a test keeps its size down). The light data is in the page. The
countries and the faint ways are asked for after it is drawn; regions, towns and summits only by who looks at them on `/map`; the view of
a trip or a trail is a file of its own. Until it is there the page shows the name and the text the server put into it.

**Colors** of adventures come from the order they began, so a new one changes none of the others.

## The map

`SiteMap` draws the map of the kit where there is one and the browser has WebGL. Otherwise, and until it has loaded, `LinesMap`: everything
as lines in an SVG, without a background. Both have the props of `src/map/types.ts`. On `LinesMap` names never lie over each other; one
without a free place is left out, as the list has it too.

## The kit

The views of a trip and a trail and the map are to be the same as in the hub's admin app: they come from its package
`@tkotosz/adventure-kit`. Everything of it goes through `src/kit.ts`. Until it is there, `src/standins/` has plain ones with the props the
package is to have. To put it in:

- `TripView`, `TrailView`: the package's, with an adapter from `Trip` and `Trail` (`shared/answers.ts`) if its types differ, and its styles.
- `loadMap`: a component with `MapProps` around the package's map. The address of MapLibre's worker comes from this app. The flight from the
  globe belongs there: once, not on a second visit, not with reduced motion.
- `src/standins/` goes, and the words of `shared/words.ts` that only `kit.ts` passes on.

Who made a trail (`content/trails.ts`) is shown below the view, by the site. A trail without an entry there gets a general line, and the
server logs a warning with its address.
