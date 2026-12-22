# ARCHITECTURE.md — normal.noodle

> How the app is put together: map and diary in the browser, free map services for search and routes, and a small backend for accounts, data, and photos.

Related docs: [PLAN.md](PLAN.md) · [DESIGN.md](../DESIGN.md) · [README.md](../README.md)

Status: **Phases 1–6 built**. Sections 2–11 below are the target design for a hosted launch (Supabase, storage, edge functions).

**What runs today (built backend)**: the app ships its own small API in `server/api.mjs` and `server/seed.mjs`. It uses Node 24 built-in `node:sqlite` and `node:http`/`crypto` with no extra packages. Vite mounts it as middleware in dev and preview (`vite.config.ts`), so the browser calls `/api/*` on the same origin. The database file is `data/normalnoodle.db` (set `NN_DB_PATH` to change it); it is created and seeded with demo travellers on first start. Passwords use scrypt. The session is an HttpOnly, SameSite=Lax cookie (`nn_session`).

- **Guest mode**: without sign-in, the app uses localStorage (`normalnoodle:v1`) and demo travellers, as in Phase 1.
- **Accounts**: sign up with email, username and password. On sign up, the guest marks, pages, follows and trips move to the account. Sign in takes email or username. `GET /api/me` returns the signed-in state; `GET /api/social` returns other travellers, visible pages and the follow graph (followers-only pages are filtered on the server).
- **Writes**: `/api/marks/:placeId`, `/api/entries`, `/api/follows/:id`, `/api/blocks/:id`, `/api/reactions`, `/api/reports`, `/api/trips`, `/api/profile`, `/api/my-data`.
- **Meetups**: `POST /api/meetups` saves a request; `POST /api/meetups/:id/respond` lets the friend accept or decline; `POST /api/meetups/:id/cancel` lets the sender remove a proposed request.
- **Photos**: saved as resized JPEG data URLs (max 960px) in the `entries.photos` JSON column for now. Move them to object storage for a hosted launch.
- **Feed ranking**: stays in the browser (`src/lib/feed.ts`), using the social graph from the API.
- **Demo travellers**: seeded accounts (`is_demo = 1`, no password) keep the ids used by the frontend demo data, so follows of demo travellers stay valid after sign up. Demo travellers cannot sign in or answer meetups.

---

## 1. Overview

```mermaid
flowchart LR
  subgraph Browser["Web app (React + Vite)"]
    UI["Pages: Map / Diary / Routes / Feed / Profile"]
    L["Leaflet map"]
    S["Supabase JS client"]
  end

  subgraph Free["Free map services"]
    N["Nominatim<br/>place search"]
    O["OSRM<br/>road routes"]
    T["OSM tiles<br/>map images"]
  end

  subgraph SB["Supabase"]
    AU["Auth<br/>magic link"]
    DB[("Postgres + RLS<br/>data")]
    ST["Storage<br/>photos"]
    FN["Edge Functions<br/>feed + meetup + nominatim proxy"]
  end

  UI --> L
  L --> T
  UI --> S
  S --> AU
  S --> DB
  S --> ST
  S --> FN
  FN --> N
  FN --> O
  FN --> DB
```

Simple rule: the browser never talks to Nominatim or OSRM directly. It calls a Supabase Edge Function. That function adds a proper `User-Agent`, caches results in Postgres, and keeps us inside the usage policy of the free services.

## 2. Stack choices

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | React 18 + Vite + TypeScript | Fast dev, simple build, static hosting |
| Map | Leaflet + OpenStreetMap tiles | Free, no API key, works with React |
| Place search | Nominatim via proxy + cache | Free, open data, same source as OSM |
| Routing | OSRM via proxy + cache | Free, real road distance and time |
| Accounts | Supabase Auth (email magic link) | No password handling |
| Database | Supabase Postgres + Row Level Security | Rules enforced in the database |
| Photos | Supabase Storage | Same service, signed URLs |
| Server logic | Supabase Edge Functions (Deno) | Small jobs: feed score, meetups, proxy |
| Hosting | Static host (Vercel / Netlify / Cloudflare Pages) | Free tier, CDN |
| Styling | Plain CSS with variables from `DESIGN.md` | No heavy UI kit, keeps the diary look |

**Why Supabase and not Firebase**: the data is relational (follows, shared places, compares). SQL fits that better. Row Level Security lets privacy rules live next to the data. Photo storage and auth come in the same project. Both have free tiers; Supabase works well here.

### Free service limits to watch

| Service | Rule | What we do |
|---------|------|------------|
| Nominatim | Max 1 request/sec, clear User-Agent, no heavy use | Server proxy + debounce (350ms) + cache in `places` table + min 1s gap |
| OSRM demo server | For light use, no uptime promise | Cache route results; self-host or switch to a paid route service before launch |
| OSM tile usage policy | No heavy scraping, no offline bulk | Standard tiles in dev; use a tile host (MapTiler, Protomaps, Thunderforest) for production |
| Supabase free tier | 500 MB DB, 1 GB storage, project pauses when idle | Fine for M1–M4 testing; paid plan before public launch |

## 3. Frontend structure

```text
src/
├─ main.tsx
├─ App.tsx                 # router + auth guard
├─ styles/
│  ├─ tokens.css           # CSS variables from DESIGN.md
│  └─ global.css
├─ pages/
│  ├─ MapPage.tsx          # map + search + marks panel
│  ├─ DiaryEntryPage.tsx   # one diary page (read / edit)
│  ├─ DiaryListPage.tsx    # all my entries
│  ├─ RoutesPage.tsx       # trip builder + route result
│  ├─ FeedPage.tsx         # Following / Discover
│  ├─ ProfilePage.tsx      # me + other users, compare view
│  └─ MeetupPage.tsx       # pick friend + destination → meetup point
├─ components/
│  ├─ map/                 # MapView, Markers, RouteLine, SearchBox
│  ├─ diary/               # StarRating, CostStamp, TransportPicker, PhotoStrip
│  └─ ui/                  # Button, PageCard, Badge, Tape, EmptyState
├─ hooks/                  # useMarks, useEntries, useFeed, useFollows
├─ lib/
│  ├─ supabase.ts          # client
│  ├─ mapApi.ts            # search, route, meetup → edge functions
│  └─ types.ts             # shared types
└─ offline/                # Phase 1 local-only store (IndexedDB / localStorage)
```

**Client state**: server data through small hooks (or TanStack Query if it earns its place). No global store for map state. URL holds filters (`?status=visited`) so views can be shared later.

**Local-first Phase 1**: marks live in `localStorage` under one key. After first sign-in, the app uploads them to `marks` (skip duplicates) and clears local data. Same data shapes, so the switch is small.

**Map rendering**: one `MapView` per page. Markers as DOM markers (Leaflet `divIcon`) so they use the diary CSS. A route is one `Polyline` with a dashed style. Tile pane gets the paper filter; markers do not.

## 4. Data model

```mermaid
erDiagram
  PROFILES ||--o{ MARKS : has
  PROFILES ||--o{ DIARY_ENTRIES : writes
  PROFILES ||--o{ FOLLOWS : "follows (follower_id / followee_id)"
  PROFILES ||--o{ TRIPS : owns
  PROFILES ||--o{ MEETUPS : joins
  PLACES ||--o{ MARKS : "marked in"
  PLACES ||--o{ DIARY_ENTRIES : "about"
  PLACES ||--o{ TRIP_STOPS : "stop at"
  DIARY_ENTRIES ||--o{ PHOTOS : has
  DIARY_ENTRIES ||--o{ REACTIONS : gets
  TRIPS ||--o{ TRIP_STOPS : contains
```

Key tables (Postgres):

```sql
-- cached places; shared by all users so search is cheaper and marks match
create table places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_local text,
  state text,
  category text,                -- heritage, nature, city, beach, ...
  lat double precision not null,
  lng double precision not null,
  osm_type text,                -- node / way / relation
  osm_id bigint,
  created_by uuid,              -- profiles(id) for user-made places; null for search-sourced
  created_at timestamptz default now(),
  unique (osm_type, osm_id)
);

-- users come from auth.users; this holds the public part
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null,
  home_place_id uuid references places(id),
  home_lat double precision,
  home_lng double precision,
  avatar_url text,
  created_at timestamptz default now()
);

alter table places
  add constraint places_created_by_fkey foreign key (created_by) references profiles(id);

create table marks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  place_id uuid not null references places(id),
  status text not null check (status in ('visited', 'planned')),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, place_id)          -- one mark per place per user
);

create table diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  place_id uuid not null references places(id),
  visited_on date not null,
  rating smallint not null check (rating between 1 and 5),
  total_cost integer check (total_cost >= 0),   -- INR, whole rupees
  transport text not null check (transport in ('train','bus','flight','car','bike','walk','other')),
  note text check (char_length(note) <= 4000),
  visibility text not null default 'public' check (visibility in ('public','followers','private')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table photos (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references diary_entries(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  storage_path text not null,   -- bucket: diary-photos, path: {user_id}/{photo_id}.webp
  caption text,
  sort_order smallint default 0
);

create table follows (
  follower_id uuid not null references profiles(id) on delete cascade,
  followee_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create table blocks (
  blocker_id uuid not null references profiles(id) on delete cascade,
  blocked_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (blocker_id, blocked_id)
);

create table reactions (
  user_id uuid not null references profiles(id) on delete cascade,
  entry_id uuid not null references diary_entries(id) on delete cascade,
  kind text not null check (kind in ('like','save')),
  created_at timestamptz default now(),
  primary key (entry_id, user_id, kind)
);

create table trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  start_place_id uuid references places(id),
  mode text default 'fastest' check (mode in ('fastest','shortest')),
  route_geojson jsonb,          -- cached OSRM geometry
  distance_m integer,
  duration_s integer,
  created_at timestamptz default now()
);

create table trip_stops (
  trip_id uuid not null references trips(id) on delete cascade,
  place_id uuid not null references places(id),
  position smallint not null,
  primary key (trip_id, position)
);

create table meetups (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references profiles(id),
  user_b uuid not null references profiles(id),
  destination_place_id uuid not null references places(id),
  meeting_place_id uuid references places(id),
  meeting_lat double precision,
  meeting_lng double precision,
  status text not null default 'proposed' check (status in ('proposed','accepted','done','cancelled')),
  route_a_geojson jsonb,
  route_b_geojson jsonb,
  created_at timestamptz default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id),
  entry_id uuid references diary_entries(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open','hidden','dismissed')),
  created_at timestamptz default now()
);
```

Indexes: `marks(user_id, status)`, `marks(place_id)`, `diary_entries(user_id, created_at desc)`, `diary_entries(visibility)`, `follows(followee_id)`, `reactions(entry_id)`, `places(lat, lng)`.

## 5. Security (Row Level Security)

RLS is on for every table. The browser key is public; it can only do what RLS allows.

```sql
-- Example: marks
alter table marks enable row level security;

create policy "own marks: full access" on marks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "visible marks: read" on marks
  for select using (
    -- a follower can see your marks, unless you blocked them
    exists (
      select 1 from follows f
      where f.follower_id = auth.uid() and f.followee_id = marks.user_id
    )
    and not exists (
      select 1 from blocks b
      where b.blocker_id = marks.user_id and b.blocked_id = auth.uid()
    )
  );
```

```sql
-- Example: diary entries
alter table diary_entries enable row level security;

create policy "own entries: full access" on diary_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "visible entries: read" on diary_entries
  for select using (
    visibility = 'public'
    or (visibility = 'followers' and exists (
      select 1 from follows f
      where f.follower_id = auth.uid() and f.followee_id = diary_entries.user_id))
  );
```

- **Storage**: bucket `diary-photos` is private. Upload path is `{user_id}/{file}`. Read uses short signed URLs (1 hour). Storage policy checks the first path part equals `auth.uid()`.
- **Edge Functions**: use the service role key only on the server. Never send it to the browser.
- **Photo processing**: on upload, resize to max 1600px and convert to WebP, then strip EXIF GPS. Can be a small Edge Function or a client-side step before upload.
- **No login needed for search**: search proxy works without a session, with a rate limit per IP.

## 6. Map services in detail

### 6.1 Place search

```text
Browser --debounce 350ms--> edge fn searchPlaces(q)
  → cache: places where lower(name) like '%q%' (limit 8)
  → if too few: call Nominatim /search?q=...&countrycodes=in&format=jsonv2&limit=8
  → map results to places rows (upsert on osm_type+osm_id)
  → return id, name, state, lat, lng
```

- Always add `countrycodes=in` to keep results inside India.
- Add `accept-language=en,hi` and store `name_local` from `namedetails` when present.
- Cache misses (no result) for 10 minutes to avoid repeat calls.
- Debounce in the browser; enforce one Nominatim call per second in the function.
- User-made place: a "can't find it? add a pin" form inserts a `places` row with `created_by = auth.uid()`.

### 6.2 Routes

```text
Browser --> edge fn planRoute(stops[], mode)
  → cache key: hash(ordered stop ids + mode)
  → OSRM:
     GET /route/v1/driving/{lng,lat};{lng,lat};...?overview=full&geometries=geojson&steps=false
     (mode=shortest: add &alternatives=false; use annotations=distance, duration)
  → return per-leg distance/time, total distance/time, geometry
```

- For multi-stop "best order": OSRM `/trip/v1/driving/...?source=first&roundtrip=false&overview=full&geometries=geojson`. Returns an optimized order. Cap stops at 8 in v1.
- Show a warning when a leg is longer than 12 hours by road: "flight may be faster". No flight routing in v1.
- Route line on the map: dashed ink blue; active leg solid with yellow under-stroke.
- Store saved trips with `route_geojson` so opening a trip needs no OSRM call.

### 6.3 Meetup point

```text
edge fn findMeetup(friendId, destinationPlaceId)
  1. route A.home → B.home (OSRM) → polyline points
  2. sample every ~10 km → set X
  3. for each X (cap 25 samples, in parallel, batched to respect rate limit):
        timeA = OSRM A.home → X; timeB = OSRM B.home → X
  4. pick X minimizing max(timeA, timeB)
  5. OSRM A.home → X → destination, B.home → X → destination
  6. save meetup row (proposed), return both routes
```

Cost control: step 3 is many calls. Cache routes by rounded coordinates (4 decimals ≈ 11 m). Put a 2-second delay budget on the function, and if time is short, return the best sample found so far.

## 7. Feed ranking implementation

Start with one Postgres function, called from the browser (or an Edge Function) with the viewer's id and a cursor.

```sql
-- Sketch: discover feed, one page
select e.*,
       (1.0 / (1.0 + extract(epoch from now() - e.created_at) / 3600 / 72)) as recency,
       case when exists (
         select 1 from follows f
         where f.follower_id = $viewer and f.followee_id = e.user_id) then 1.0 else 0.35 end
         as connection,
       coalesce(pops.score, 0) as popularity
from diary_entries e
left join lateral (
  select least(1.0, log(10, 1 + count(*)) / 3.0) as score
  from reactions r where r.entry_id = e.id
) pops on true
where e.visibility = 'public'
  and not exists (
    select 1 from blocks b
    where (b.blocker_id = $viewer and b.blocked_id = e.user_id)
       or (b.blocker_id = e.user_id and b.blocked_id = $viewer))
  and not exists (
    select 1 from reports rp where rp.entry_id = e.id and rp.status = 'hidden')
order by (1.0 * recency + 1.2 * connection + 0.8 * taste + 0.3 * popularity) desc,
         e.created_at desc
limit 20;
```

- **Taste match**: precompute a small table `user_taste(user_id, key, weight)` where key is a state or a category, from the user's marks. Refresh on mark change (trigger or function call).
- **Pagination**: keyset cursor on `(score, created_at, id)` is hard with live scores. For v1, compute a page of 20 with `offset` and a short cache (60s per viewer). Move to a materialized feed table if it gets slow.
- **Following tab**: same query with `where followed`, order by recency only.
- **Explainability**: return `top_signal` (recency / connection / taste / popular) with each post for a small label ("you follow them", "you both want this place").
- **Config**: weights in one table `feed_weights(key, value)` or one JSON file deployed with the function.

## 8. Edge Function endpoints

| Function | Auth | Input | Output |
|----------|------|-------|--------|
| `search-places` | anon or user | `q` | list of places (max 8) |
| `plan-route` | user | `stop_ids[]`, `mode` | legs, total km/min, geometry |
| `find-meetup` | user | `friend_id`, `destination_id` | meeting point, two routes |
| `get-feed` | user | `tab` (following / discover), `cursor` | scored entries + author + place + photos + `top_signal` |
| `report-entry` | user | `entry_id`, `reason` | ok |

Upload notes: photos can go straight from browser to Storage with the user's session; a trigger or a small function then strips EXIF and makes the thumbnail.

## 9. Environments and config

`.env.local` (never committed):

```text
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<public anon key>
```

Edge Function secrets (Supabase dashboard):

```text
NOMINATIM_URL=https://nominatim.openstreetmap.org
NOMINATIM_USER_AGENT=normalnoodle/0.1 (contact@example.com)
OSRM_URL=https://router.project-osrm.org
```

Tiles: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` in dev with the paper filter. Replace with a tile host for production and put the key in env.

## 10. Cost picture

| Stage | What is needed | Monthly cost |
|-------|----------------|--------------|
| Dev / M1–M3 | Supabase free tier, OSM tiles, Nominatim, OSRM demo | ₹0 |
| Small launch | Supabase Pro (no pause, backups, more storage), tile host free/starter | about $25 + small tile cost |
| Growth | Own OSRM or a paid route API, image CDN, more DB | depends on traffic |

## 11. Risks and mitigations

| Risk | Mitigation |
|------|------------|
| Nominatim or OSRM demo limits or blocks us | Proxy, cache, 1 req/sec limit; plan a self-hosted OSRM and a tile host before launch |
| Free service changes terms | Keep `mapApi.ts` as one adapter layer; swap providers in one place |
| Feed is empty for new users | Discover tab shows public popular entries from day one |
| Photo storage grows fast | Resize + WebP on upload, 6 photos per entry, 5 MB per original cap |
| Privacy leak through photos | Strip EXIF GPS, private bucket, signed URLs |
| Meeting point is in a forest | Prefer samples near a town; round to the nearest place within 15 km in a later version |
| Scope creep (comments, chat, booking) | Keep Phase 7 list closed until M5 ships |

## 12. Phase to architecture map

| Phase | Uses |
|-------|------|
| 1 Map + marks | Leaflet, OSM tiles, Nominatim via proxy, `places`, `marks` (local store first) |
| 2 Diary | Supabase Auth + DB + Storage, `diary_entries`, `photos` |
| 3 Routes | OSRM via proxy, `trips`, `trip_stops` |
| 4 Accounts + friends | `profiles`, `follows`, `blocks`, RLS, compare query |
| 5 Feed | `reactions`, `reports`, `user_taste`, `get-feed` |
| 6 Meetups | `meetups`, `find-meetup`, OSRM matrix |

## 13. Open architecture questions

1. Where to host the frontend: Vercel, Netlify, or Cloudflare Pages? All work; pick one when Phase 1 ships.
2. Map tiles for production: MapTiler free tier vs self-hosted Protomaps. Cost and India detail need a test.
3. Do comments ever come? Current answer: no. Likes and saves are enough for v1.
4. Do we need Realtime (live meetup updates) in Phase 6? Only for the accept state. Polling every 10s may be enough.
