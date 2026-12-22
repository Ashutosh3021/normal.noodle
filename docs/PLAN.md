# PLAN.md — normal.noodle

> A travel diary on a map of India. Letterboxd for travellers: mark places, keep a diary, find routes, meet friends, and scroll a feed of other people's trips.

Working name: **normal.noodle**. Status: **Phases 1–6 built**. The app has a built-in Node + SQLite backend for accounts, follows, feed, meetups and saved trips. Guest mode (local browser data) still works. Photos are saved as small JPEG data URLs in the database for now.

Related docs: [DESIGN.md](../DESIGN.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [README.md](../README.md)

---

## 1. Product summary

India has many places to see. People save them in notes apps, screenshots, and group chats. They forget what they saw, what it cost, and who they wanted to go with.

normal.noodle gives every place on the map one of three states:
- **✕ Visited** — you have been there. You can write a diary page.
- **◷ Planned** — you want to go there.
- **Maybe** (optional, later) — saved for later.

From there it adds:
- **Diary pages** with rating, total cost, transport, note, and photos.
- **Routes** that connect places by actual roads, not straight lines.
- **Friends**: follow people, see their marks, find places you both want to visit.
- **Feed**: diary pages from people you follow and from people with the same taste.
- **Meetups**: a shared start point so two friends can travel together.

## 2. Who it is for

- **The planner**: has a list of 30 places in a notes app. Wants them on a map.
- **The diary keeper**: wants to remember a trip, not just tick a checkbox.
- **The sharer**: wants friends to see where they went and what it cost.
- **The duo**: two friends who keep saying "we should go". Needs a real start point and route.

## 3. Principles

1. **Diary first, dashboard never.** The app feels like paper. See [DESIGN.md](../DESIGN.md).
2. **One place = one mark.** No duplicate marks for the same place by the same user.
3. **Every public thing can be private.** Visibility is a per-entry setting.
4. **No dead ends.** Empty feed shows public popular entries; empty map shows search.
5. **Words next to icons.** Marks, transport, and status always show a label.
6. **Cheap first.** Use free map services in early phases. Add paid or hosted parts only when a phase needs them.

---

## 4. Core objects

| Object | What it is | Key fields |
|--------|------------|------------|
| Place | A point on the map | name, local name, lat/lng, state, category |
| Mark | One user's link to a place | user, place, status (`visited` / `planned`), updated at |
| Diary entry | Details of one visit | date, rating 1–5, total cost (INR), transport, note, visibility |
| Photo | Image on a diary entry | file, caption, order |
| Follow | One-way link between users | follower, followee |
| Trip | A route plan with stops | title, start place, stops in order, route result |
| Meetup | Shared start point for two friends | user A, user B, destination, meeting point, status |
| Reaction | Like or save on a diary entry | user, entry, type |
| Report / Block | Safety tools | reporter, target, reason; blocker, blocked |

## 5. Features (build order)

### Phase 1 — Map and marks (single user, local data)
- [x] Map of India, starts centered on India, zoom limited to the country.
- [x] Search by place name (English and Hindi input), results drop pins.
- [x] Tap a place → add mark: **Visited** or **Planned**.
- [x] Mark icons: ✕ for visited, ◷ for planned (shape and label, not color only).
- [x] Filter marks by status. List view of all marks next to the map.
- [x] Marks saved in the browser for this phase (no account yet).

**Done when**: I can search "Hampi", mark it planned, reload, and still see it.

### Phase 2 — Diary
- [x] A visited mark opens a diary page form.
- [x] Fields: visited date, rating (1–5 stars), total cost in INR, transport mode (train / bus / flight / car / bike / walk), note, photos (up to 6).
- [x] Photo upload with preview; photos stored in file storage.
- [x] Diary page view: looks like a paper page with taped photos.
- [x] Each diary entry has a visibility setting: public, followers only, private.
- [x] Map and diary list show entries with rating and cost.

**Done when**: I can write one entry with a photo and read it later as a page.

### Phase 3 — Routes
- [x] Pick two or more places (or a planned list) → build a route.
- [x] Route follows real roads using OSRM. Show distance and travel time.
- [x] Route mode: shortest time (default) or shortest distance. User can switch.
- [x] Multi-stop order: pick "best order" option (OSRM trip service or nearest-neighbor).
- [x] Route drawn as a dashed pencil line on the map. Stop list shows distance and time per leg.
- [x] Save a route as a Trip.

**Done when**: I select 3 places and see a road route with total km and total hours.

### Phase 4 — Accounts, friends, connections
- [x] Sign in with email or username and password. Pick a username. (Magic link is a later addition.)
- [x] Move local marks, pages, follows and trips to the account on first sign up.
- [x] Profile page: home city, count of visited states, visited places, planned places, diary pages.
- [x] Follow and unfollow. Block a user (button on the compare card).
- [x] Friend's marks as a second layer on the map (different outline, not a new color family).
- [x] Compare view: "places you both visited", "places only they visited", "places you both plan".
- [x] Privacy rules enforced on the server, not in the UI.

**Done when**: two accounts can follow each other and see shared visited and planned places.

### Phase 5 — Feed
- [x] Feed tab: posts from people you follow, plus discovery posts.
- [x] Two tabs: **Following** and **Discover**.
- [x] Each post: a diary page card with photo, place, rating, cost, transport, and author.
- [x] Like and save. Report button. Block hides all posts from that user.
- [x] Ranking (see section 6): recency, connection, taste match, popularity.
- [x] Cold start: Discover shows public popular entries when the user follows too few people.

**Done when**: a new user sees useful posts on day one, and a followed user's new entry shows near the top.

### Phase 6 — Meetups ("collision point")
- [x] Pick a friend and a place you both planned (or any place).
- [x] The app finds a meeting point between your two home cities using road travel time.
- [x] Meeting point is fair: the longest travel time for either person is as small as possible.
- [x] Each person gets a route: home → meeting point → destination.
- [x] Meetup card shows both routes, both distances, and a "both start here" pin.
- [x] Meetup states: proposed, accepted, declined. Requests are saved and the friend can accept or decline.

**Done when**: two friends with different home cities get one shared start point and two routes to the destination.

### Phase 7 — Later extras (not now)
- [ ] Public share link for a profile or a trip.
- [ ] Yearly travel recap ("your year on the road").
- [ ] Lists: "Monsoon trips in the North-East", "Weekend getaways from Pune".
- [ ] Place pages: average rating and cost from all public entries.
- [ ] Hindi and other language UI.
- [ ] Offline map and diary for low-signal areas.
- [ ] Achievements: states covered, monuments seen, etc.

---

## 6. Feed ranking (first version)

Score each visible diary entry or new mark:

```
score = 1.00 * recency
      + 1.20 * connection
      + 0.80 * taste_match
      + 0.30 * popularity
```

- **Recency**: time decay. `1 / (1 + age_hours / 72)`. A 3-day-old post scores about half of a new one.
- **Connection**: `1.0` if the author is followed, `0.35` if a friend of a friend, `0` otherwise.
- **Taste match**: share of the post's state or category that appears in the viewer's visited or planned marks. Range 0–1. Caps at 1 so one hobby cannot flood the feed.
- **Popularity**: `log10(1 + likes + 2*saves)` scaled to 0–1. Small weight on purpose.
- **Hard rules**: no blocked users; no reported-and-hidden entries; private entries never appear; followers-only entries only for followers.
- Weights live in one config file. Change them without touching the query logic.
- Log which part of the score won, so we can test changes later.
- **Not in v1**: collaboration filtering models, embeddings, "because you liked" explanations.

## 7. Meetup point algorithm (Phase 6)

First version, simple and explainable:
1. Get the route between home A and home B by road (OSRM). It gives a polyline and travel time.
2. Sample points along that route, about every 10 km, plus both home cities.
3. For each sample point X, get road time A → X and B → X.
4. Pick X that minimizes `max(timeA, timeB)` — the fair point where neither person travels much longer than the other.
5. Routes for the meetup: A → X → destination and B → X → destination.

Later: limit to points with a railway station or town, so the meeting point is practical.

## 8. Safety, privacy, moderation

- Visibility per diary entry: `public`, `followers`, `private`. Enforced in the database, not only hidden in the UI.
- Report on every post, comment-free in v1 (no comments yet, fewer problems).
- Block hides the blocked user from feed, search, and map layers.
- No public location history by default. Home city is user-entered, optional.
- Photo uploads: size limit, type check, strip EXIF GPS data (a home photo can leak an address).
- Rate limit search and uploads per user.
- Under-13 users are not allowed (state in sign-up terms).

## 9. UI/UX summary

Handwritten diary design: cream paper, ink text, one red rubber stamp, hand-drawn marks, taped photos, a fold-out map page. Full spec, tokens, components, and rules: [DESIGN.md](../DESIGN.md).

Key rules:
- Handwriting for headings, place names, notes, and stamps. Clean sans for body, forms, and numbers.
- Visited = red ✕, planned = ink-blue clock. Shape and label always together.
- Feed is a stack of paper pages, not a tile wall.
- Motion is paper-like: page turn, stamp thud, route draw. Reduced motion turns it off.

## 10. Decisions made

| Topic | Decision |
|-------|----------|
| Map | Leaflet + OpenStreetMap |
| Place search | Nominatim (free) |
| Routing | OSRM (free public server for v1) |
| Accounts and data | Built-in Node + SQLite backend (see architecture); Supabase remains the target for hosted launch |
| Rating | 5 stars only, no sub-scores in v1 |
| Cost | One total cost per diary entry, in INR |
| Feed | Four-signal score; no ML in v1 |
| Comments | Not in v1 |
| Admin | None in v1; reports go to a simple list |

## 11. Open questions

1. Route choice: default "fastest by time" or "shortest by distance"? Current plan: fastest by time, with a switch.
2. Should a visited mark always have a diary page, or is a mark without a page fine? Current plan: a mark is fine; the diary page is optional.
3. Can users add a place that Nominatim does not find (custom pin)? Current plan: yes in Phase 2, with a name field.
4. Meetup point: fair by road time, or a real town with a station? Current plan: road time first, stations later.
5. Public "visited count" on profiles: show by default or opt-in? Current plan: show counts, hide detailed map until the user shares it.

## 12. Milestones

| Milestone | Phases | What ships | Needs money? |
|-----------|--------|------------|--------------|
| M1 — Map diary | 1, 2 | Search, marks, diary pages (guest local, or account on server) | No |
| M2 — Plan a trip | 3 | Road routes and saved trips | No |
| M3 — Friends | 4 | Accounts, follows, compare view | Free tier |
| M4 — The feed | 5 | Feed, likes, reports | Free tier |
| M5 — Travel together | 6 | Meetup point and shared routes | Free tier |

Start with M1. Each phase is useful on its own.
