# AGENTS.md

personal-hub-site is the public site of a personal-hub: a React app (Vite, TypeScript) and a small Node server without a
framework, one image; a platform service of personal-hub. It reads only the public GraphQL API. personal-hub's architecture and
contract are the source of truth for that API. How the site is put together: `docs/architecture.md`.

## Commands

Everything runs in containers (Node from the pinned image; the browser tests in Playwright's).

- `make lint`: TypeScript (strict, no emit), with the server, the mock and the tests.
- `make test`: unit tests (Vitest, `*.test.ts` beside the code): the server over HTTP with a stand-in API, the saved queries
  against `schema/public.graphql` and the gateway's limits, everything that is computed.
- `make test-browser`: Chromium on the **built** site with invented data (`tests/browser/`), on a phone and a desktop. What the
  files share is in `app.mjs`: it fails a test on any error in the console and any request to another address but the map's
  background. A new `*.test.mjs` is picked up by itself.
- `make test-image`: builds the image and tries it. It catches a file the server needs and the image lacks.
- `make check`: all of them.
- `make mock`: the site on http://localhost:5197 with hot reload. Without Docker: `npm ci && npm run mock`; `npm run build &&
  npm run mock:built` hands out the built one, as the browser tests have it.

**This repository builds a Docker image and knows nothing of where or how it runs.** What the image accepts is in the README ("The
image"): keep it in step with the code. Version, settings, routes and labels are decided in personal-hub (`services/site.yaml`).

**A release** is a GitHub release `vX.Y.Z` on `main` (`gh release create v1.2.3 --generate-notes`): it runs the checks and
publishes `tkotosz/personal-hub-site:X.Y.Z`, once; the tag is the only version. Its notes say when it needs a new setting, or a
public field that has to be live first.

## The mock

`mock/main.ts` runs the site's own server with the API and its pictures on the same address. `mock/data.ts` has the invented
adventures, planned trips and places; every query runs against `schema/public.graphql`. `?mock=<scenario>` in any address chooses what the API
answers (kept in the cookie `mock`): `full`, `lakes` (as `full`, without the page of a lake), `lake` (as `full`, without the list of lakes), `noLakes` (as `full`, without both), `empty`, `one` (one finished
trip, no places, no lakes), `down`. `empty` and `one` are without the owner's own words, invented in `mock/texts.ts`. `/adventures/lantern-trail` is an earlier address. `mock/lakes.ts` has
eight invented lakes, one of them with a page; `/adventures/laps-of-mirror-lake` is its earlier address. They and `mock/water.ts`, which draws them, are
the same as in the mock of personal-hub-admin. `mock/gear.ts` has the invented
kits, with photos drawn from the same outlines the API gives; `/gear/two-nights-by-bike` is an earlier address.

## Layout

- `content/`: the texts and names that come from no service. `TODO(owner)`: what the owner still has to write, `null` or an empty list until then: its part is left out.
  Never write something that only stands in for it; invented texts are in `mock/texts.ts`.
- `operations/`: the saved queries, one file each; its name is the name in the code.
- `schema/public.graphql`: the public API, put together from the public schemas of trips, explore, activities and inventory.
- `shared/`: what the server and the app both use: the types of the answers, addresses, the menu, how numbers, days and
  weights are written.
- `server/`: `site.ts` answers requests, `html.ts` writes what is of one page into `index.html`, `api.ts` asks the public API.
- `src/`: the app. `pages/`, `home/` (the cards, also those of lakes), `gear/` (the parts of a kit's page), `map/` (whichever map it is, and the plain one), `api.ts`, `router.tsx`.
- `src/kit.ts`, `src/kit/`: the one door to the package shared with the admin app (`@tkotosz/adventure-kit`): the views of a trip, a
  trail and lakes, and the map. What should look or work differently there is changed in the package, in personal-hub-admin.

## Rules that are easy to break

- **This repository is public.** Only invented people, places, trails and dates in tests, mock and examples. Of the owner only what
  is in `content/`.
- **A part is there only when it has something in it:** no "coming soon", no empty heading, no menu item that leads to nothing.
- **The menu, the intro, the name of an adventure and the title and text of a kit are written twice,** in `server/html.ts` (before any code runs) and in
  `src/Menu.tsx`, `src/pages/Home.tsx`, `src/pages/opening.tsx` (`Waiting`), `src/gear/GearTitle.tsx` and `src/pages/KitPage.tsx`. They have to be the same to the letter, or the
  page jumps; browser tests compare them.
- **No class of the site is named as one of `adventure-kit`'s** (`.trip…`, `.trail…`, `.lake…`): its styles stay once a map or an adventure was opened.
- **Node runs the server's TypeScript as it is:** only types that can be left out (no `enum`, no parameter properties), imports with
  `.ts`, and no package: the image has none. `server/`, `shared/` and `content/` import nothing from `src/`.
- A saved query changes its id with every byte. A new public field is live before a site that asks for it. A list in the public
  schema needs `@listSize`, or it counts as 100 (`tests/operations.test.ts` counts).
- Whatever goes from the API into HTML goes through `escaped`, into the page's JSON through `embedded`.
- The policy in `server/site.ts` allows no other address but the map's background, and no style or script written into the page. Nothing else may be loaded from elsewhere: no
  fonts, no statistics, no pictures.
- An address once given stays: `/adventures/<slug>` and `/gear/<slug>` answer 301 when the adventure or the kit has another now.
- **`og:image` is only ever a JPEG** (`preview` of a trip, a trail or a lake): not everyone who shows a link can read WebP. A kit has none, so no picture.
- **A weight never looks complete when it is not:** whatever shows a sum goes through `shared/gear.ts`, which adds the `+` and how many things are not weighed. What the maker says is "about".
- `useEffect` callbacks never return a value by accident: `() => { scrollTo(0, 0); }`, not `() => scrollTo(0, 0)`.
- Pin exact package and image versions.
