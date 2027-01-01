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
from the address in `content/site.ts`. MapLibre's worker is a file of the site (`src/kit.ts` says which), so there is no `blob:` for it.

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
map with MapLibre, the countries and the faint ways are asked for after it is drawn; regions, towns and summits only by who looks at them
on `/map` or comes close enough; the view of a trip or a trail is a file of its own. Until it is there the page shows the name and the
text the server put into it, or the list had, with the menu where the view has it.

**Colors** of adventures come from the order they began (`shared/colors.ts`), so a new one changes none of the others. A trail has the
same one on its own page: there the server says which, as the page does not load the list.

**Cards and map** light up together: whichever of the two the mouse or the focus is on, the home page and the list of `/map` know it
as `lit` and tell the other.

## The map

`SiteMap` shows the kit's map (`src/kit/LiveMap.tsx`) where the browser has WebGL. Until it is there, and where it can't be shown (no
WebGL, its file gone, no background), `LinesMap` is in its place: everything as lines in an SVG. The lines wait a moment before they
show themselves, so most visits see only the one map. Both have the props of `src/map/types.ts`. On either, names never lie over each
other; one without a free place is left out, as the list has it too.

- **On the home page** it is the top of a page to scroll past: no finger moves it, and only the adventures can be tapped. It flies in from
  the globe once for each visitor (`src/home/flight.ts` keeps that in the browser), and not with reduced motion.
- **On `/map`** everything can be tapped: a country, region, town or summit is then shown in the list, and one chosen in the list is gone
  to. Countries turn into regions and those into towns closer in, as in the hub; a country without a region stays as a whole among the
  regions (`src/kit/levels.ts`). The chosen one has a line around it at every level, and the map goes no closer than it has its color.

## The kit

The views of a trip and a trail and the map are the same as in the hub's admin app: they come from its package `@tkotosz/adventure-kit`
(the folder `packages/adventure-kit` of personal-hub-admin; its `README.md` says what is in it). Only `src/kit.ts` and `src/kit/` know it:

- `shown.ts` turns what the public API answers into what the views draw; `TripPage` and `TrailPage` put the site's menu and foot around them.
- `LiveMap.tsx` is the kit's map with the props of the site's.
- `styles.ts` loads the kit's styles and, after them, what the site changes (`src/styles/kit.css`). They stay when one goes back to the home
  page, so the site has no class named as one of the kit's (`.trip…`, `.trail…`, `.adventure-label`).

Without `tools` the views have nothing of the owner's. Another version of the kit: change its address in `package.json`, `npm install`.

Who made a trail is part of what the API says of it (`source`), and shown below the trail with the way to their website.
