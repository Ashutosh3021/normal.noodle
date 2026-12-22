# normal.noodle

**Letterboxd, but for places on a map of India.**

You mark where you have been (✕) and where you want to go (◷). Then you write the diary page: rating, cost, transport, photos. Then you see your friends' pages, and plan a trip so two people can start from the same point.

> Status: **Phases 1–6 built**. The app has its own small Node + SQLite backend inside the repo: accounts, follows, feed with real users, saved trips and meetups with accept/decline. You can still use it as a guest (data stays in this browser). Demo travellers are seeded accounts. Memes below explain how it works.

## Run it

```sh
npm install
npm run dev      # http://localhost:3001 (API runs in the same server)
npm run build    # typecheck + production build
npm run preview  # serve the build with the API on port 3001
```

Screens: Map, Diary, Routes, Feed, Friends, Together (meetups), Profile, Sign in. Map tiles and place search use OpenStreetMap and Nominatim. Road routes and meeting points use OSRM. The meeting point falls back to a straight-line estimate when OSRM is not reachable.

Data lives in `data/normalnoodle.db` (SQLite, created on first start, not in git). Set `NN_DB_PATH` to use another file. Guest mode keeps marks, pages and trips in the browser; sign up to move them into an account on the server.

---

## So what is this thing?

![A traveller stamping a big red cross on a map of India](docs/memes/stamp.png)

*POV: you mark a place as visited. No spreadsheet. No screenshots folder. Just a red cross on the map.*

---

## Step 1 — Search the place

![A confused traveller with a magnifying glass over a map of India](docs/memes/search.png)

Type "Hampi". Type "Tawang". The app squints at the map of India and finds it. Places come from OpenStreetMap, so they are free and real.

---

## Step 2 — Mark it

![Split image: a traveller stamps a red cross on a map; a happy clock looks at the map](docs/memes/marks.png)

- **✕ Visited** = you have been there.
- **◷ Planned** = you want to go there.

That is the whole system. Each mark shows a shape and a word, so nobody has to guess.

---

## Step 3 — Find the shortest practical route

![A traveller in a car chooses between a short dashed line and a long winding road with cows and chai stalls](docs/memes/route.png)

Pick places, get a real road route with distance and time. The app picks the road. The cows and chai stops are still your decision.

---

## Step 4 — Write the diary page

![An open diary with stars, a red stamp, a rupee coin, taped photos of Indian monuments and chai](docs/memes/diary.png)

One page per visited place: rating, total cost, how you got there, a note, and photos if you want. It looks like a diary, not a form.

---

## Step 5 — Scroll the feed

![A happy person in bed scrolling a phone that shows a tall stack of diary pages](docs/memes/feed.png)

Pages from people you follow, plus pages from people with the same taste. New, close, and matching your marks rank higher. It is a pile of diary pages, not an endless tile wall.

---

## Step 6 — Travel together

![Two travellers with backpacks walk toward a big red pin on a map of India](docs/memes/meetup.png)

Pick a friend and a place you both want to see. The app finds a **meeting point** between your two home cities, so both routes start there and neither person travels much longer than the other.

![Two travellers shake hands over a map of India covered with crosses and clocks](docs/memes/connect.png)

Follow people. See their marks. Find the places you both visited and the places you both want to go.

---

## How it works (the boring part, in one screen)

- **Map**: Leaflet + OpenStreetMap, no API key.
- **Place search**: Nominatim, with a cache.
- **Routes**: OSRM, real roads, distance and time.
- **Accounts, data, meetups**: built-in Node + SQLite API (`server/api.mjs`, Node 24 `node:sqlite`), session cookie, scrypt passwords. Supabase stays the target for a hosted launch — see architecture.
- **Feed**: four signals — recency, who you follow, taste match, popularity — added into one score.

```text
Browser (React + Leaflet)  →  /api (Node + SQLite: accounts, follows, entries, trips, meetups)
                           →  Nominatim (places), OSRM (routes)
```

Full design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

What is real: map, search, marks, diary pages with photos, road routes and saved trips, the feed ranking formula, follow and compare, meeting point search, accounts with sign in, real travellers and their pages and marks, saved meetup requests with accept/decline. Demo-only: the eight seeded starter travellers (their pages and home cities) and their base likes and saves. Photos are data URLs in SQLite for now, not object storage.

## The plan

| Phase | What ships |
|-------|------------|
| 1 | Map of India, search, ✕ visited and ◷ planned marks |
| 2 | Diary pages: rating, cost, transport, note, photos |
| 3 | Road routes and saved trips |
| 4 | Accounts, follows, compare your marks with a friend |
| 5 | Feed with the four-signal ranking |
| 6 | Meetups: shared start point, two routes, saved requests, accept or decline |

Full plan: [docs/PLAN.md](docs/PLAN.md)

## The look

Handwritten diary: cream paper, blue-black ink, one red stamp, ruled lines, taped photos, a fold-out map page. Handwriting only for headings and notes; body text stays readable.

Full design system: [DESIGN.md](DESIGN.md)

---

## Meme credits

All eight meme images were made for this project with an image generator. No existing meme templates or real people were used. Files live in [docs/memes/](docs/memes/).
