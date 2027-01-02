# Architecture

```
browser ── the site's address ── proxy ─┬─ /graphql     → the public GraphQL API (saved queries only, by GET)
                                        ├─ /pictures/…  → trips (pictures, and the clips of videos)
                                        ├─ /gear/<32 hex>/… → inventory (pictures only)
                                        └─ the rest     → this server ── inside the hub ── the public GraphQL API
```

The site has no data of its own and no login. The public API has only what the owner put on the site, so nothing here decides what
may be seen.

## The server

Node's own `http`, no package (`server/`). It reads the built files once at its start and answers only those by address, so no path can
lead elsewhere. A request for a page:

1. `pageOf` (`shared/pages.ts`) says which page an address is; the app uses the same.
2. It asks the public API: for an adventure `head` and `kits`, for every other page `adventures`, `numbers` and `kits`, for a kit also `kit`, for the home page also `plans` and `lakes`, for `/lakes` also `lakes`. An answer is used again for 30
   seconds, a missing one for 3, so many visitors at once ask once, and what the owner takes off is gone within a minute.
   No more than 10 questions about addresses run at once, and their answers are kept apart from the others: whoever makes up
   addresses neither keeps the hub busy nor makes the home page ask again. How often one visitor may ask is for the proxy to limit.
3. It puts into `index.html`: title, description, `og:` tags; the menu and the first texts as plain HTML; and what it knows as JSON
   (`PageData`), with which the app starts instead of asking again.

| What | Answer |
|---|---|
| An adventure, or a lake with its laps | 200 with its name, text and preview (`og:image`, a JPEG that `trips` makes of the cover) in the header |
| `/lakes` | 200 with the title and text of the list. It has no picture of its own, so its preview is that of a lake with a page |
| A kit | 200 with its name and text in the header, without a picture: those of kits are WebP |
| An address it had before | 301 to the present one, kept for 5 minutes only: an adventure or a kit can get an old name back |
| Nothing there, or taken off | 404 with the page "Not found" |
| `/map` with nothing to show, `/gear` without a kit, `/lakes` while the list is not on the site | 404 |
| No answer from the API in 2 seconds | the page with the general title; the app asks for itself. An adventure's, a kit's and that of the lakes has the status 503, so that a search engine comes back instead of keeping that title |

**Search engines** stay away until `INDEXED` is `true`: `X-Robots-Tag: noindex` on every answer of this server. The proxy puts the same on every answer of
the address until then, as the API and the pictures are not this server's. `robots.txt` lets crawlers in all the same: one that is kept out never reads the
`noindex`, and may list an address it was only linked to. After that there is `sitemap.xml`, which `robots.txt` names;
while the API gives no answer it is a 503, as a list without the adventures, the lakes or the kits would say that they are gone.

**Files** in `/assets/` have a hash in their name and are kept for good; HTML is asked for every time. A file of an earlier version
is a 404; the page that wanted it offers to load itself anew.

**The owner's own words** (`TEXTS` in `content/site.ts`: intro, projects, about) are in the data of every page (`PageData.texts`), and the app takes
them from there: the menu goes by them everywhere, and the mock can have invented ones. One that is not written is left out like any part without anything in it.
Words in the about text can lead somewhere (`shared/said.ts`). The app makes them links only once it knows that their page is on the site, so a text can name an
adventure or a kit before it is there.

**The policy** (`POLICY` in `server/site.ts`): scripts, pictures, videos and answers from the site's own address only, and the map's background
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
on `/map` or comes close enough; the view of a trip, a trail or lakes is a file of its own. Until it is there the page shows the name and the
text the server put into it, or the list had, with the menu where the view has it.

**Colors** of adventures come from the order they began (`shared/colors.ts`), so a new one changes none of the others. A trail has the
same one on its own page: there the server says which, as the page does not load the list. They take turns with seven colors; the eighth is that of the lakes, on the map,
in their cards and on their pages.

**Planned** (`src/home/Plans.tsx`): the trips still to come that the owner lets be told, with their name, sentence, month and about how long they
are. The public API says no more of them, so they have no page, are no links and are not on the map. They are a question of their own
(`plans`): without an answer, or without any, the home page is as it is without them and says nothing about it.

**A trip of one day** (`isOneDay` in `src/home/TripCards.tsx`: its first day is its last, so never one under way) has its climb on its card in
place of its way: the 100 heights the API gives of such a trip only (`climbOf` in `src/home/strip.ts`). Its facts say no number of days. Without heights the card is as of any
trip. On its page the kit has the climb and the day by the clock instead of a list of days, in the trip's time zone. Only of such a trip the
API says times and where along the way a photo was taken.

**Lakes** are two things on the site, each with a switch of its own: the list of those worth riding around (`publicLakes`), and the page of one with its
laps (`publicLakePages` for the cards, `publicLakePage`). They are questions of their own (`operations/lakes.graphql`, `lake.graphql`). A lake is never
among the adventures, but its page is below `/adventures/`, so `publicAddress` says `LAKE`.

- **On the home page** below "Finished": a card for each lake with a page (`src/home/LakeCard.tsx`), and the row of all lakes at one scale (`LakeRow.tsx`), which leads to
  `/lakes`. The two longest loops set the scale, by CSS alone (`--km`, how long a kilometer is); on a phone it also leaves room for the name of the narrower one. The drawing is the kit's (`LakeDrawing`); its look here is in `home.css`, as the
  kit's own styles come with the map, or never.
- **On the map of the home page** all lakes are one adventure (`lakesOnMap` in `src/map/adventures.ts`): a solid line around those ridden around, a dashed one around the others, and one
  name, which leads to `/lakes`. Without the list it is the lake with a page, which leads there. Either way each lake is drawn once. Its `id` is that address, which no slug can be. It
  lies under the adventures and gets its name last (`isUnder`), so no adventure loses its name to it. `/map` has no lakes.
- **The map waits for them**, for at most a second (`Home`): who comes from another page of the site does not have them yet, and it would move once more. In the home page itself they are there from the start.
- **Neither brings a map or a menu item.** Without an answer the home page is as it is without them, and "Try again" for the adventures asks for them again, as for everything else that failed.

**Cards and map** light up together: whichever of the two the mouse or the focus is on, the home page and the list of `/map` know it
as `lit` and tell the other.

## The map

`SiteMap` shows the kit's map (`src/kit/LiveMap.tsx`) where the browser has WebGL. Until it is there, and where it can't be shown (no
WebGL, its file gone, no background), `LinesMap` is in its place: everything as lines in an SVG. The lines wait a moment before they
show themselves, so most visits see only the one map. When it comes later, it fades in over
them before they go. Both have the props of `src/map/types.ts`. On either, names never lie over each other; one without a free place is
left out, as the list has it too.

- **On the home page** it is the top of a page to scroll past: no finger moves it, and only the adventures can be tapped. It flies in from
  the globe once for each visitor (`src/home/flight.ts` keeps that in the browser), and not with reduced motion.
- **On every later visit** the adventures there are dim at first, as the others are beside a lit one, and light up one after the other in the
  order they began (`src/home/lightUp.ts`), the lakes as one at the place of their first lap. The home page only says which are not lit yet (`unlit`); either map fades them by itself, so there is one
  change for each adventure and none for each picture. It begins when the lines are drawn and somebody can see them, on the plain map
  where the other can't be shown or takes more than 3 seconds. The mouse, the focus or a finger ends it, and then all are lit. Once for each
  load of the page, and not with reduced motion.
- **On `/map`** everything can be tapped: a country, region, town or summit is then shown in the list, and one chosen in the list is gone
  to. Countries turn into regions and those into towns closer in, as in the hub; a country without a region stays as a whole among the
  regions (`src/kit/levels.ts`). The chosen one has a line around it at every level, and the map goes no closer than it has its color.

## Gear

A kit here is what the owner takes along; "the kit" elsewhere, and `src/kit/`, is the package `adventure-kit`. `/gear` has every kit on the site, `/gear/<slug>` one; the tabs beside the title are links between them (all bikes have one tab together).
Whether there is "Gear" in the menu comes from the list `kits`, which every page has. A kit with all that is in it (`kit`) is in the page,
so the app asks for nothing when it starts.

- **The photo** (`src/gear/Packed.tsx`): each bag is a button in the shape of its outline. The lit one is cut out of a dark layer by an SVG
  mask with a soft edge: no line around it. Outlines are measured in the photo's own `width` and `height`; the drawing over it has these as
  its `viewBox`, so both always fit. A bag chosen in the list that is only on the other photo brings that one. Both photos are loaded, so
  turning shows the other at once.
- **What is missing leaves no hole:** without a photo it is the list, which then says the bag of each thing; without outlines the bags are
  chosen in the list; without variants there is no switch; without a picture a group is its name, and a kit in the list of them its weight.
- **Before the code runs** the server writes the title, the tabs and the text as the app draws them, and everything in the kit as a plain list
  (`.plain`): for who has no JavaScript. With JavaScript it shows itself only after 2 seconds, so that nothing jumps when the app is there.
- **The large number** (`src/gear/Total.tsx`) is left out while more of what is carried is not weighed than is. Sums count the maker's
  weights too, without an "about": the note at the end of the page says so.
- **A bike** (`describes`) weighs what the bike does: its parts have no sums. Its photos are all shown: the first beside what is said of it
  when it has no picture of its own, the others below.

## The package `adventure-kit`

The views of a trip, a trail and lakes and the map are the same as in the hub's admin app: they come from its package `@tkotosz/adventure-kit`
(the folder `packages/adventure-kit` of personal-hub-admin; its `README.md` says what is in it). Only `src/kit.ts` and `src/kit/` know it:

- `shown.ts` turns what the public API answers into what the views draw (what is null there and may only be missing here is left out), and says where the clip of a video is: beside its picture, and loaded
  only when it is played; `TripPage`, `TrailPage`, `LakePage` and `LakesPage` put the site's menu and foot around them.
- `LiveMap.tsx` is the kit's map with the props of the site's.
- `styles.ts` loads the kit's styles and, after them, what the site changes (`src/styles/kit.css`). They stay when one goes back to the home
  page, so the site has no class named as one of the kit's (`.trip…`, `.trail…`, `.lake…`, `.adventure-label`).

Without `tools` the views have nothing of the owner's. Another version of the kit: change its address in `package.json`, `npm install`.

Who made a trail is part of what the API says of it (`source`), and shown below the trail with the way to their website.
