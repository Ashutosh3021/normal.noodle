# DESIGN.md — normal.noodle

> A travel diary that happens to live on a map. Ink on paper, not a dashboard.

Working name: **normal.noodle**. Change the name in the logo only; the design does not depend on it.

Related docs: [docs/PLAN.md](docs/PLAN.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [README.md](README.md)

---

## 1. Visual Theme & Atmosphere

**Style**: Handwritten personal diary — ruled paper, blue-black ink, one red rubber stamp, taped photos.
**Keywords**: paper, ruled lines, ink, rubber stamp, highlighter, taped photo, margin note, fold-out map.
**Tone**: Warm, personal, calm, a little playful — NOT corporate, NOT neon, NOT "travel booking site", NOT glassmorphism.
**Feel**: A notebook you carry on every trip. The map is the fold-out page at the back. Every place gets a stamp or a page.

**Interaction Tier**: L2 — smooth interaction (page turn, stamp thud, route draw). No scroll-jacking, no parallax, no 3D camera.
**Dependencies**: CSS only. No animation library. Fonts from Google Fonts. No icon font: marks are hand-drawn SVG or text glyphs.

**Surfaces**
- Paper: warm cream. Ruled line: faint blue, every 32px on diary pages.
- Ink: dark blue-black for all text and sketchy outlines.
- Stamp red: visited marks, main buttons, the one loud thing.
- Marker yellow: selection, the current day, a highlight behind one phrase.
- Ink blue: planned marks, route line, links.

---

## 2. Color Palette & Roles

```css
:root {
  /* Backgrounds */
  --bg: #F6F0E4;              /* desk / page background: aged paper */
  --surface: #FFFCF5;         /* diary page, cards */
  --surface-alt: #EFE6D4;     /* kraft paper: side panels, map frame */
  --surface-hover: #FBF4E6;   /* row and card hover */

  /* Borders & rules */
  --border: #D9CCB4;          /* default outline */
  --border-hover: #B8A585;    /* hover outline */
  --rule: rgba(43, 76, 126, 0.14); /* ruled notebook line */

  /* Text (ink) */
  --text: #1F2A44;            /* headings, main text: blue-black ink */
  --text-secondary: #4B5463;  /* body copy */
  --text-tertiary: #857F72;   /* captions, dates, meta */

  /* Accent */
  --accent: #C8402F;          /* stamp red: CTA, visited mark, active tab */
  --accent-hover: #A83222;
  --accent-soft: rgba(200, 64, 47, 0.12); /* stamp red wash */
  --highlight: #F2CE5C;       /* marker yellow */
  --planned: #2B4C7E;         /* ink blue: planned mark, route line */
  --planned-soft: rgba(43, 76, 126, 0.10);

  /* RGB variants for rgba() */
  --bg-rgb: 246, 240, 228;
  --ink-rgb: 31, 42, 68;
  --accent-rgb: 200, 64, 47;

  /* Semantic */
  --success: #3F7D53;
  --error: #C8402F;
  --warning: #B77A14;

  /* Type */
  --font-hand: "Caveat", "Kalam", cursive;
  --font-heading: "Kalam", "Caveat", cursive;
  --font-body: "Nunito Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  /* Sketchy radius and paper shadow */
  --radius-sketch: 255px 12px 225px 14px / 14px 225px 12px 255px;
  --radius-note: 4px;
  --shadow-paper: 0 1px 0 rgba(var(--ink-rgb), 0.08), 0 10px 24px -12px rgba(var(--ink-rgb), 0.28);
  --shadow-lift: 0 2px 0 rgba(var(--ink-rgb), 0.08), 0 18px 32px -14px rgba(var(--ink-rgb), 0.34);
}
```

**Color Rules:**
- All colors come from CSS variables. No hard-coded hex inside components.
- One loud accent per screen: stamp red. Ink blue is the second voice (planned, routes, links). Marker yellow is a highlight only, never a button fill.
- Green and orange are signals only (saved toast, warning). Never decorative.
- Text never sits directly on the paper texture. Use `--surface` or `--bg` solid behind text.
- Status is not color alone: visited has a cross shape, planned has a clock shape. Color-blind users can still tell them apart.

---

## 3. Typography Rules

**Font Stack:**
```css
@import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;600;700&family=Kalam:wght@400;700&family=Nunito+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');
```

| Role | Font | Size | Weight | Line Height | Letter Spacing |
|------|------|------|--------|-------------|----------------|
| Hero H1 | Caveat | clamp(2.75rem, 5vw, 4.5rem) | 700 | 1.0 | 0.01em |
| Page title (place name) | Caveat | clamp(2rem, 4vw, 3.25rem) | 700 | 1.05 | 0.01em |
| Section H2 | Kalam | 1.75rem | 700 | 1.2 | 0 |
| H3 (card title) | Kalam | 1.25rem | 700 | 1.3 | 0 |
| Body | Nunito Sans | 1rem | 400 | 1.6 | 0 |
| Body strong | Nunito Sans | 1rem | 700 | 1.6 | 0 |
| Note (diary text) | Caveat | 1.5rem | 500 | 1.45 | 0.01em |
| Label / button | Nunito Sans | 0.9375rem | 700 | 1.2 | 0.02em |
| Caption / meta | Nunito Sans | 0.8125rem | 600 | 1.4 | 0.04em |
| Stamp number (cost, count) | Caveat | 1.75rem | 700 | 1.0 | 0.02em |
| Mono (coords, debug only) | JetBrains Mono | 0.8125rem | 400 | 1.5 | 0 |

**Typography Rules:**
- Handwriting (`Caveat`, `Kalam`) is for headings, place names, diary notes, and stamps. Never for body text under 18px, inputs, buttons, or numbers the user must read fast.
- `Kalam` carries Devanagari. Use it for place names in Indian scripts. Fallback order: `Kalam`, then `Caveat`.
- Headings get a small hand-drawn underline (2px ink stroke, slightly wavy) — max one per section.
- **NEVER use**: Inter/Roboto as a display font, all-caps handwriting, letter-spaced script, or more than two handwriting faces on one screen.
- **Text Decoration**: no gradient text, no drop shadow on text, no letterpress. Emphasis = marker yellow highlight (`background: linear-gradient(transparent 55%, var(--highlight) 55%)`) or bold ink.

**Reading limits:**
- Diary note column: max 62ch.
- Meta rows (date, cost, transport) read as one line each: `Date · Cost · Transport`.

---

## 4. Component Stylings

### Buttons

```css
.btn {
  display: inline-flex; align-items: center; gap: 0.5rem;
  min-height: 44px; padding: 0.625rem 1.25rem;
  font: 700 0.9375rem/1.2 var(--font-body);
  color: var(--text); background: var(--surface);
  border: 2px solid var(--text);
  border-radius: var(--radius-sketch);
  box-shadow: 2px 3px 0 rgba(var(--ink-rgb), 0.9);
  cursor: pointer;
  transition: transform 120ms ease, box-shadow 120ms ease, background 120ms ease;
}
.btn:hover { background: var(--surface-hover); transform: translate(-1px, -1px); box-shadow: 3px 4px 0 rgba(var(--ink-rgb), 0.9); }
.btn:active { transform: translate(1px, 1px); box-shadow: 1px 1px 0 rgba(var(--ink-rgb), 0.9); }
.btn:focus-visible { outline: 3px solid var(--planned); outline-offset: 3px; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; box-shadow: none; transform: none; }

.btn--primary { /* the rubber stamp: main action */
  color: #FFFCF5; background: var(--accent); border-color: var(--accent);
  box-shadow: 2px 3px 0 var(--accent-hover);
}
.btn--primary:hover { background: var(--accent-hover); box-shadow: 3px 4px 0 #8A2719; }

.btn--quiet { /* text-only action */
  background: transparent; border-color: transparent; box-shadow: none; padding-inline: 0.75rem;
}
.btn--quiet:hover { background: var(--surface-alt); transform: none; box-shadow: none; }
```

### Cards (diary page)

```css
.page-card {
  position: relative;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-note);
  box-shadow: var(--shadow-paper);
  padding: 1.5rem;
  max-width: 640px;
}
.page-card::before { /* ruled lines, only on diary entry cards */
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(transparent 0 31px, var(--rule) 31px 32px);
  border-radius: inherit;
  opacity: 0.7;
}
.page-card:hover { box-shadow: var(--shadow-lift); }
.page-card:focus-within { border-color: var(--border-hover); }

.tape { /* washi tape that holds a photo or a note */
  position: absolute; top: -12px; left: 24px;
  width: 84px; height: 24px;
  background: rgba(242, 206, 92, 0.75);
  transform: rotate(-3deg);
  border-left: 2px dashed rgba(var(--ink-rgb), 0.15);
  border-right: 2px dashed rgba(var(--ink-rgb), 0.15);
}
```

### Navigation (diary header)

```css
.nav {
  display: flex; align-items: center; justify-content: space-between;
  gap: 1rem; padding: 1rem 1.5rem;
  background: var(--bg);
  border-bottom: 1px solid var(--border);
}
.nav__logo { font: 700 1.75rem/1 var(--font-hand); color: var(--text); text-decoration: none; }
.nav__tabs { display: flex; gap: 0.25rem; }
.nav__tab {
  min-height: 44px; padding: 0.5rem 0.875rem;
  font: 700 0.9375rem/1 var(--font-body); color: var(--text-secondary);
  background: transparent; border: 0; border-radius: var(--radius-sketch); cursor: pointer;
  text-decoration: none;
}
.nav__tab:hover { background: var(--surface-hover); color: var(--text); }
.nav__tab[aria-current="page"] {
  color: var(--accent);
  text-decoration: underline wavy var(--accent) 2px; text-underline-offset: 6px;
}
```

### Links

```css
.link { color: var(--planned); text-decoration: underline 1.5px; text-underline-offset: 3px; }
.link:hover { color: var(--accent); text-decoration-color: var(--accent); }
```

### Tags / Badges (status stamps)

```css
.badge {
  display: inline-flex; align-items: center; gap: 0.375rem;
  padding: 0.125rem 0.625rem; min-height: 28px;
  font: 700 0.8125rem/1 var(--font-body); letter-spacing: 0.02em;
  border: 1.5px solid currentColor; border-radius: var(--radius-sketch);
  background: transparent;
}
.badge--visited { color: var(--accent); background: var(--accent-soft); }
.badge--planned { color: var(--planned); background: var(--planned-soft); }
.badge--visited::before { content: "✕"; font-weight: 800; }
.badge--planned::before { content: "◷"; font-weight: 700; }
```

### Map marks

- **Visited**: hand-drawn red cross (`✕`) in a rough circle, slight rotation per mark (hash of place id, −6° to +6°). 28px at rest.
- **Planned**: ink-blue clock doodle, 28px. A small tick mark inside shows "still waiting".
- **Meeting point**: two small arrows pointing to one pin, red with yellow tape.
- **Route**: 3px dashed line, `stroke-dasharray: 2 10`, `stroke-linecap: round`. One route color (ink blue) for all users. The active route is solid ink with a yellow under-stroke.
- **Map tiles**: muted cream wash. A CSS filter is fine for v1: `filter: sepia(0.18) saturate(0.75) contrast(0.95) brightness(1.02);` Put it on the tile pane, never on marks.
- Marks scale to 40px when selected. Always include a text label in a paper chip next to the selected mark.

### Search input (handwritten note line)

```css
.search {
  width: 100%; min-height: 48px;
  padding: 0.625rem 0.25rem;
  font: 500 1.375rem/1.3 var(--font-hand); color: var(--text);
  background: transparent;
  border: 0; border-bottom: 2px solid var(--text);
  border-radius: 0;
}
.search::placeholder { color: var(--text-tertiary); }
.search:focus-visible { outline: none; border-bottom-color: var(--accent); box-shadow: 0 4px 0 -2px var(--highlight); }
```

### Photo print

```css
.photo {
  background: #fff; padding: 10px 10px 28px;
  box-shadow: var(--shadow-paper);
  border-radius: 2px;
  transform: rotate(var(--tilt, -1.5deg));
  max-width: 240px;
}
.photo img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.photo figcaption { font: 500 1.125rem/1.2 var(--font-hand); color: var(--text-secondary); text-align: center; padding-top: 6px; }
```

### Rating and cost

- Rating: five hand-drawn stars. Filled stars are yellow with an ink outline; empty stars are outline only. Each star is a 44px tap target when editable. Always show the number too ("4 / 5") for screen readers.
- Cost: `₹1,250` in `--font-hand` inside a rough red stamp outline. Label it "Total cost".
- Transport: one small doodle icon (train, bus, flight, car, bike, walk) plus its word. Never icon alone.

---

## 5. Layout Principles

**Container:**
- Max width: 1200px (map + page column), page content 1100px.
- Padding: 24px on phone, 48px on desktop.
- Text-heavy variant (a single diary entry): 720px.

**Spacing Scale:** 4, 8, 12, 16, 24, 32, 48, 64 (px). Section gap 48px (24px on phone). Card internal padding 24px.

**Grid:**
```css
.layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(320px, 400px); gap: 24px; align-items: start; }
@media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
```

**Principles:**
- One idea per screen: the map, a diary entry, the feed, or a profile. Navigation is a short header, not a sidebar.
- The map is the fold-out page: it gets the largest area on the map screen.
- Every list item is a paper row, never a dense table. Cap one row to two lines of text.
- Left-align text. No centered paragraphs except the empty state.
- Use whitespace and ruled lines to keep order. Do not add boxes inside boxes.

---

## 6. Depth & Elevation

| Level | Treatment | Use |
|-------|-----------|-----|
| 0 Flat | No shadow, 1px `--border` | Map frame, section dividers, badges |
| 1 Paper | `--shadow-paper` | Diary page card, feed card, search results panel |
| 2 Lift | `--shadow-lift` | Hovered card, open popover, map chip |
| 3 Stack | Two offset paper sheets behind (2px and 5px, rotated 0.6° and −0.8°) | Active diary entry, feed page at top of stack |
| 4 Overlay | `--shadow-lift` + backdrop `rgba(31,42,68,0.35)` | Modal (photo viewer, confirm delete) |

- Depth reads as paper layers, not floating glass. No blur, no glow, no gradient shadow.
- Tape and paper clips are the only decorative depth elements. Use them on photos and pinned notes, not on buttons.

---

## 7. Animation & Interaction

**Motion Philosophy**: Like handling paper. Quick, tactile, few moving parts.
**Tier**: L2.

### Base
- Durations: 120ms (press), 180ms (hover), 280ms (page turn), 420ms (stamp, route draw).
- Easing: `cubic-bezier(.2, .8, .2, 1)`. No bounce, no spring.

### Entrance & signature moments
```css
@keyframes page-turn {
  from { opacity: 0; transform: perspective(1200px) rotateY(-12deg) translateX(16px); transform-origin: left center; }
  to   { opacity: 1; transform: none; }
}
.entry-open { animation: page-turn 280ms cubic-bezier(.2, .8, .2, 1) both; }

@keyframes stamp-thud {
  0%   { opacity: 0; transform: scale(1.6) rotate(-8deg); }
  60%  { opacity: 1; transform: scale(0.94) rotate(var(--rot, -4deg)); }
  100% { opacity: 1; transform: scale(1) rotate(var(--rot, -4deg)); }
}
.mark-visited.is-new { animation: stamp-thud 420ms cubic-bezier(.2, .8, .2, 1) both; }
```
- Route draw: animate `stroke-dashoffset` from the route length to 0 over 600ms, one time on route show.
- Feed load: the next page slides in from below with 12px travel and fades in. No stagger longer than 240ms total.
- Reduced motion:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
  .mark-visited.is-new, .entry-open { animation: none; }
}
```

### Hover & focus
- All interactive elements: 44px min target, 3px visible focus ring (`--planned`), hover state is background change or 1px lift. Never hover-only information.
- Map marks: hover shows the place name chip; click selects and opens the actions (visited / planned / open diary).

---

## 8. Do's and Don'ts

### Do
- Keep the paper calm: cream background, ink text, one red accent.
- Pair every mark shape with its word (Visited / Planned) in lists, badges, and legends.
- Use hand fonts for titles, place names, diary notes, and stamps only.
- Give every screen one clear main action: "Add to diary", "Save entry", "Follow".
- Keep text contrast at least 4.5:1 on paper colors (`--text` on `--surface` is 12.9:1).
- Show a plain empty state in hand text, for example: "No places yet. Find one on the map."
- Keep tap targets at 44px or more, especially stars, marks, and tabs.
- Keep photos straight or tilted at most ±3°. More looks messy.

### Don't
- ❌ No gradients, neon accents, glassmorphism, or dark neon "travel app" look.
- ❌ No handwriting for long body text, forms, or numbers below 18px.
- ❌ No paper texture or grain image behind running text.
- ❌ No full-map tilt, 3D globe, or animated fly-through on first load.
- ❌ No icon-only buttons for the main actions.
- ❌ No red/green-only status. Visited and planned always differ by shape and label.
- ❌ No infinite grid of identical cards. The feed is a pile of pages, not a tile wall.
- ❌ No stock-photo hero banner or "Book now" style CTAs. This is a diary, not a booking site.
- ❌ No hidden hover-only controls, and no scroll-jacking.
- ❌ No more than two handwriting faces on one screen.

---

## 9. Responsive Behavior

**Breakpoints:**
| Name | Width | Key Changes |
|------|-------|-------------|
| Desktop | > 1024px | Map and page column side by side. Feed is a single 640px column with a right margin note area. |
| Tablet | 768–1024px | Map full width with the diary page below. Feed column centered 640px. |
| Mobile | < 768px | One column. Bottom tab bar (Map, Feed, Diary, Profile). Map is 60vh, panel slides up as a paper sheet. |

**Touch Targets:** minimum 44px. Map marks 28px visually with a 44px hit area.

**Collapsing Strategy:**
- Side panel becomes a bottom sheet with a grab handle.
- Tabs move to a bottom bar on mobile.
- Photo rows become a horizontal scroll with snap.
- Nav drops the logo tagline first; tabs stay.
- Multi-step forms become one field per step.

```css
@media (max-width: 767px) {
  .nav { padding: 0.75rem 1rem; }
  .layout { grid-template-columns: 1fr; gap: 16px; }
  .page-card { padding: 1.25rem; max-width: none; }
  .photo { max-width: 46vw; }
  .bottom-tabs { position: sticky; bottom: 0; display: grid; grid-template-columns: repeat(4, 1fr); background: var(--surface); border-top: 1px solid var(--border); padding-bottom: env(safe-area-inset-bottom); }
}
```

**Accessibility**
- `prefers-reduced-motion` disables all motion (see section 7).
- Map has an accessible list view of marks with the same actions (a tab: "List" next to "Map").
- Form errors show as text next to the field, in ink and with an icon. Never red border only.
- Place search results announce count and place name with `aria-live="polite"`.

---

## Design references used
- `awesome-design-md` (`design-md/basecamp/DESIGN.md`): document-like paper feel, single accent discipline, paper sheet depth. Adapted, not copied.
- `design-taste-frontend` (Taste Skill): one dominant idea per screen, plain copy, browser checks at 1440 / 768 / 390.
- `web-design`: spec-first structure and the 9-section template.
