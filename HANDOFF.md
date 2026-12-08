# SAQI — Handoff Prompt for Next AI

## 1. PROJECT OVERVIEW

**Name:** Saqi  
**Tagline:** "Is your soil smartly put?"  
**Purpose:** CS-club hackathon agriculture web app — plot-level crop verdicts from NASA POWER climate normals (25 years), corrected by a live root-zone probe (emulated via Wokwi ESP32). Multi-zone management, plant database research, trilingual AI agronomist (EN/FR/AR), glass/callimorphic UI, dark/light mode.

**Live URL:** https://saqi-blond.vercel.app  
**GitHub Repo:** https://github.com/XareDev/saqi  
**Project Root:** `C:\Users\xared\Documents\Default Project\saqi`

---

## 2. CURRENT STATE (what is built & working)

### Tech Stack
- **Framework:** Next.js 15.5.29 (App Router), React 19.3.1
- **Styling:** Plain CSS (Tailwind was attempted but broke ESM — see notes below), CSS variables for dark/light mode
- **Maps:** Leaflet 1.9.4 + react-leaflet 5.0.0
- **Icons:** lucide-react
- **Animations:** framer-motion (installed, lightly used)
- **Data:** NASA POWER (climate normals, free/open), Open-Meteo (forecasts, free/open), OpenPlantDB (plant data, no-auth), Trefle (plant API, needs token)
- **Database:** In-memory store (MongoDB optional via `MONGODB_URI`)
- **Deploy:** Vercel (production)

### Pages (10 routes, all build & deploy cleanly)
| Route | Status |
|-------|--------|
| `/` | Landing page — hero, features, legal foundation |
| `/plots` | Multi-zone list — cards with live score, open / edit (rename) / delete, Add zone (Microtask 6) |
| `/plots/[id]` | Zone detail — map, crop + soil type-in pickers, stage/water source, live verdict, irrigation call, delete (Microtasks 5–6) |
| `/research` | Crop research via OpenPlantDB (no auth) + local seed fallback |
| `/wokwi` | Wokwi field node connection guide |
| `/login` | Demo login (`demo@saqi.dz/demo123`, `farmer@saqi.dz/agri2026`) |
| `/legal` | Legal & privacy (Algeria Decree 20-254, Law 18-07, 2026 Finance Law) |
| `/api/readings` | POST ingest probe reading → irrigation decision |
| `/api/plots` | POST upsert plot |
| `/api/plots/[id]/verdict` | GET crop verdict score |
| `/api/plots/[id]/readings` | GET last 48h readings |
| `/api/plots/[id]/forecast` | GET 7-day forecast |
| `/api/chat` | POST trilingual AI agronomist |
| `/api/health` | GET health |
| `/api/replay` | POST replay synthetic drying curve |

### What WORKS
- TypeScript typecheck: clean
- `npm run build`: clean (10 pages)
- All 9 smoke-check API endpoints pass against live URL
- Server-side rendering works on all pages, including `/plots/[id]` (fixed in Microtask 1)
- GitHub repo pushed, Vercel deployed & aliased to `saqi-blond.vercel.app`
- Vercel env vars set: `OPENAI_API_KEY`, `MONGODB_URI`

### What is BROKEN / needs fixing (PRIORITY)
1. ~~**`/plots/[id]` returns 500 on SSR.**~~ ✅ **FIXED — Microtask 1.** (original notes kept below for context)
   **`/plots/[id]` returned 500 on SSR.** `useParams()` in Next.js 15 dynamic route fails during static prerender. Need `dynamicParams = true` + read `id` from URL safely, or make the page fully client-side with `useSearchParams`/window.location. The page imports `MapRectangleSelector` which uses `useMap()`/`useMapEvent()` — those must only run client-side (already guarded with `mounted` state).
2. ~~**CSS not loading on some renders**~~ ✅ **FIXED — Microtask 2** (root cause: stylesheet was always linked, but ~140 utility classes had no CSS rules) — the user reported "CSS IS NOT FUCKING LOADING." Root cause was Tailwind v4 ESM incompatibility with Next.js. Currently using **pure CSS** in `app/globals.css` (no Tailwind, no PostCSS). Build passes. Verify the CSS link `<link rel="stylesheet" href="/_next/static/css/...">` appears in rendered HTML.
3. **Map (Leaflet/react-leaflet) may not render** on first load if `leaflet.css` isn't bundled. A `<link>` to `unpkg.com/leaflet@1.9.4/dist/leaflet.css` is in `app/layout.tsx` head.
4. **AI chat responses** are currently short/local deterministic engine. User wants them elevated/longer (120–200 words, reasoning, actionable). The LLM path (`OPENAI_API_KEY`) is wired but system prompt says "under 130 words" — needs raising.
5. ~~**Dropdowns**~~ ✅ **FIXED — Microtask 5.** `CropPicker`/`SoilPicker` are type-in search + icon data cards, fully wired into `/plots/[id]`. No `<select>` anywhere on `/plots` or `/plots/[id]`.
6. ~~**Design is "depressing"/"AI slop"**~~ ✅ **Palette, tokens and clay system overhauled — Microtask 4 (CSS only; component-level layout fixes still open, see Microtask 4 notes)** — current claymorphism dark-green theme. User wants a proper overhaul: not depressing, better colors (not "selling houses"), dark/light mode, claymorphism but refined.

---

## 3. KEY FILES & STRUCTURE

```
saqi/
├── app/
│   ├── layout.tsx              # Root layout — ThemeProvider, Nav, ErrorBoundary, Leaflet CSS link
│   ├── page.tsx                # Landing page
│   ├── globals.css             # ALL CSS (plain CSS — claymorphism, dark/light, utilities)
│   ├── login/page.tsx          # Demo login
│   ├── legal/page.tsx          # Legal & privacy (Algeria law)
│   ├── plots/page.tsx          # Zone list
│   ├── plots/[id]/page.tsx     # Zone detail (SSR fixed — Microtask 1)
│   ├── research/page.tsx       # Crop research (OpenPlantDB)
│   └── wokwi/page.tsx          # Wokwi connection guide
├── components/
│   ├── providers.tsx           # ThemeProvider (dark/light), ThemeToggle
│   ├── nav.tsx                 # Top navigation
│   ├── error-boundary.tsx      # React error boundary
│   ├── map-rectangle-selector.tsx  # Leaflet map + rectangle selector + undo/redo
│   ├── ChatPanel.tsx           # Chat (old, may be unused)
│   ├── Typeahead.tsx           # Shared type-in combobox (Microtask 5)
│   ├── CropPicker.tsx          # Crop search + data cards (live)
│   └── SoilPicker.tsx          # Soil search + data cards (live)
├── lib/
│   ├── types.ts                # TypeScript types (Plot, PlotState, etc.)
│   ├── crops.ts                # 10 Algerian crops with requirements
│   ├── scoring.ts              # Verdict scoring engine
│   ├── irrigation.ts           # Irrigation decision logic
│   ├── power.ts                # NASA POWER / Open-Meteo fetch
│   ├── store.ts                # In-memory store (MongoDB option)
│   ├── chat.ts                 # AI chat (local deterministic + OpenAI path)
│   └── zones.ts                # Zone store (localStorage) + /api/plots/* wrappers (Microtask 6)
├── wokwi/
│   ├── sketch.ino              # ESP32 firmware
│   ├── diagram.json            # Wokwi wiring
│   └── README.md               # Wokwi connection steps
├── scripts/
│   ├── smoke.mjs               # End-to-end smoke test (9 checks)
│   └── fetch-seeds.mjs         # Seed fetch script
├── .env.example                # Env var template
├── package.json
├── next.config.ts
├── tsconfig.json
├── README.md
├── WOKWI_CONNECTION.md
└── HANDOFF.md                  # (this file — create it)
```

---

## 4. WHAT THE NEXT AI SHOULD DO (todo list, in order)

### Phase 1: Fix the breakage (do this first)
1. ✅ **DONE (Microtask 1) — Fix `/plots/[id]` 500 error.** Next.js 15 + `use client` + `useParams()` SSR issue. Options:
   - Set `export const dynamicParams = true` AND read `id` safely (guard against undefined during SSR)
   - OR convert page to read `id` via `window.location.pathname` in `useEffect` and render skeleton until mounted
   - Ensure `MapRectangleSelector` only mounts `MapContainer` after `mounted === true` (already done)
2. ✅ **DONE (Microtask 2) — Verify CSS loads on all pages.** Check `/_next/static/css/*.css` is linked in HTML. The pure-CSS `globals.css` should bundle fine.
3. **Run `npm run typecheck` and `npm run build` locally — both must pass clean.**
4. **Run `node scripts/smoke.mjs BASE=<deployed-url>` — all 9 checks must pass.**

### Phase 2: Design overhaul (user's main complaint) — ✅ stylesheet part DONE (Microtask 4); components still to do
Current: dark claymorphism green theme that user calls "depressing"/"AI slop"/"selling houses."
Requirements:
- **Not depressing.** Use brighter, plant-fresh colors (sage, moss, terracotta, warm neutrals) — not dark green/black.
- **Dark mode + light mode** both polished.
- **Claymorphism but refined** — soft shadows, rounded cards, depth without looking muddy.
- ~~**Replace dropdowns** with type-in search + icon data cards~~ ✅ DONE — Microtask 5.
- ~~**Multi-zone management** — "tomato zone, x zone, y zone", each with own map, crop, verdict~~ ✅ DONE — Microtask 6.
- **Map: draggable rectangle tool** — select crop location on map, multi-select, redo/undo (already in `MapRectangleSelector` — polish it).
- **Reusable, competitive-grade UI** — looks like a real agtech product, not a student project.

### Phase 3: Elevate the AI
Current: short deterministic answers (~50 words).
Requirements:
- **Longer, substantive responses** (120–200 words) with reasoning, numbers, actionable next steps.
- **Grounded in plot context** (coordinates, crop, verdict, recent readings).
- **Trilingual:** English / French / Arabic.
- **System prompt** in `lib/chat.ts` currently says "Keep answers under 130 words" — change to encourage detail.
- OpenAI path (`OPENAI_API_KEY` env var set on Vercel) — use it for richer responses; fall back to local engine.

### Phase 4: Plant API & multi-crop
Current: `OpenPlantDB` (no auth) + local seed crops (10 Algerian crops).
Requirements:
- **Plant API lookup** when user researches a crop (tomato, date palm, wheat, etc.) — show real botanical data.
- **Multi-crop management** — user can manage multiple zones with different crops simultaneously.
- ~~**Zone management UI** — add/remove zones, each with own location + crop + verdict~~ ✅ DONE — Microtask 6. (Plant API lookup + `/research` still open.)

### Phase 5: Legal / Security / Login (already done but review)
- Login page with demo creds (localStorage — NOT production security, disclose this)
- Legal page: Algeria Executive Decree 20-254 (amended 25-311), 2026 Finance Law (6-year tax exemption), Law 18-07 personal data
- Add proper privacy disclaimer, terms, data handling notice
- Add any essential security headers

---

## 5. HOW TO TEST & DEPLOY

### Local
```bash
cd C:\Users\xared\Documents\Default Project\saqi
npm install
npm run typecheck      # must pass
npm run build          # must pass
npm run dev            # http://localhost:3000
```

### Smoke test (against deployed URL)
```bash
node scripts/smoke.mjs BASE=https://saqi-blond.vercel.app
# All 9 checks must PASS
```

### Deploy (when ready)
```bash
git add -A
git commit -m "your message"
git push origin main
vercel --prod --yes    # or let Vercel auto-deploy on push
```

### Env vars to set on Vercel (optional but recommended)
- `OPENAI_API_KEY` — for real LLM chat (local engine works without it)
- `MONGODB_URI` — for persistent storage (in-memory works without it)
- `NEXT_PUBLIC_APP_URL` — the deployed HTTPS URL (Wokwi posts to this)

---

## 6. IMPORTANT NOTES / GOTCHAS

- **Tailwind v4 is ESM-only and breaks Next.js `require()`** — do NOT use `@tailwindcss/postcss` or Tailwind v4. Use pure CSS (`globals.css`) or Tailwind v3 with proper PostCSS config. The current build uses plain CSS — keep it that way unless you know how to configure v3.
- **Next.js 15 dynamic routes:** `useParams()` can be `undefined` during SSR. Use `dynamicParams = true` and guard client-only code with `mounted` state or `useEffect`.
- **react-leaflet `useMap()`/`useMapEvent()`** must run inside a `MapContainer` and only on client. Guard with `useState(false)` → `setMounted(true)` in `useEffect`.
- **Wokwi cannot POST to `localhost`.** Must deploy to public HTTPS URL first, then set `APP_URL` in `wokwi/sketch.ino`.
- **Demo auth is localStorage only** — not production security. Disclose in pitch.
- **Emulated soil probe** (potentiometer in Wokwi) — disclose in pitch; no field accuracy claims.

---

## 7. DELIVERABLES WHEN DONE

1. Fixed `/plots/[id]` (no 500)
2. CSS loads on all pages (dark + light mode polished)
3. Design overhaul — not depressing, claymorphism refined, plant-fresh colors
4. ✅ No dropdowns — type-in + icon data cards (Microtask 5)
5. ✅ Multi-zone management UI (Microtask 6)
6. Map: draggable rectangle, multi-select, undo/redo
7. Elevated AI responses (120–200 words, trilingual)
8. Plant API integration for crop research
9. Login + legal/privacy pages complete
10. `npm run typecheck`, `npm run build`, smoke test all PASS
11. Deployed to Vercel, GitHub pushed

---

## 8. CONTACT / CONTEXT

- **Team:** 2 people, CS club hackathon
- **Deadline:** Hackathon submission (email due ~16:00 local)
- **Buyer angle:** greenhouse & palm-farm operators, Algeria's south, via cooperatives/input retailers
- **Investor angle:** Algeria startup law 20-254 → tax incentives, Nokia 40% water-savings benchmark

---

Good luck. The repo is at https://github.com/XareDev/saqi — clone it, fix the zone page, overhaul the design, elevate the AI, deploy.

---

## 9. MICROTASK LOG

### Microtask 1 — Fix SSR 500 on `/plots/[id]` — ✅ COMPLETE

**Files changed:** `app/plots/[id]/page.tsx` (only this file + this HANDOFF.md). No design/CSS/other pages touched.

**There were two independent causes of the 500** (the original diagnosis, `useParams()`, was not the real one):
1. **`window is not defined` at module load.** The static `import MapRectangleSelector` pulls in `react-leaflet`/`leaflet`, which touch `window` the moment the server evaluates the module. The component's internal `mounted` guard cannot help because the crash happens before it ever renders. **Fix:** import it with `next/dynamic` and `{ ssr: false }` (still from `@/components/map-rectangle-selector`, with a "Loading map…" placeholder). The component's own `mounted` guard around `<MapContainer>` is untouched.
2. **Null dereference during SSR.** `plot` is `null` on the server and first client render (set only in `useEffect`), but the Soil card did `plot.soil.charAt(0)` unguarded. **Fix:** page now renders a skeleton until `mounted && plot`.

**Other changes in `page.tsx`:**
- Kept `export const dynamic = "force-dynamic"` and `export const dynamicParams = true`.
- `id` read safely: `useParams()` (typed, null-safe, array-safe) with fallback to `window.location.pathname` inside `useEffect`; unknown ids still fall back to `zone-1` as before.
- Added `mounted` and `zoneId` state; plot-loading effect now depends on `[mounted, zoneId]`.

**Verified locally:** `npm run typecheck` ✅ · `npm run build` ✅ (10 pages; `/plots/[id]` shows as `ƒ` dynamic) · `next start`: `/plots/zone-1|zone-2|zone-3|nonexistent|zone%201` all HTTP 200, zero server errors · headless Chromium: all three zones hydrate, correct title + verdict score, Leaflet container mounts, zero console errors. Other routes (`/`, `/plots`, `/research`, `/wokwi`, `/login`, `/legal`, `/api/health`) still 200.

**Not yet done / observed, deliberately left alone (out of scope):**
- The map wrapper uses classes like `h-[500px]`, but `globals.css` is plain CSS with no such rule, so the Leaflet container likely renders at **zero height** (Playwright reports it as hidden). This belongs to Phase 1 item 2/3 (CSS + map rendering) — verify visually on the deployed site.
- Smoke test against the live URL (`node scripts/smoke.mjs BASE=...`) not run: needs a deploy first.
- Not committed/pushed/deployed.

### Microtask 2 — Verify/fix global CSS on every page — ✅ COMPLETE

**Files changed:** `app/globals.css` only (plus this HANDOFF.md). No Tailwind added, no components touched, no `layout.tsx` change needed.

**Linking: already correct.** `app/layout.tsx` imports `./globals.css`; the rendered HTML of `/`, `/plots`, `/plots/zone-1`, `/plots/zone-3`, `/research`, `/wokwi`, `/login`, `/legal` all contain `<link rel="stylesheet" href="/_next/static/css/<hash>.css">`, and that file serves HTTP 200 as `text/css` on every route. There is no `postcss.config`/`tailwind.config`.

**The real problem was unapplied rules, not a missing link.** Pages are written with Tailwind-style class names (`grid`, `md:flex-row`, `p-6`, `h-[500px]`, `bg-primary/10`, `hidden md:flex`…) but `globals.css` is plain CSS and defined only a handful of them. 135+ classes used on live routes had no rule: grids rendered as `display:block`, the Leaflet map was 0px tall, the nav's `hidden` did nothing, spacing/padding was missing, etc.

**Fixes in `app/globals.css`:**
1. **`--muted` was declared twice** in `:root` and `.dark` (RGB triple, then an `rgba()` that overrode it), making `rgb(var(--muted))` invalid, so "muted" text silently inherited the full foreground color. Removed the two `rgba` duplicates; `.text-muted-foreground` now uses `--muted-foreground`.
2. **Appended a clearly marked `UTILITY LAYER (Microtask 2)` block** at the end of the file: plain-CSS equivalents of every utility class used on live routes (spacing, grid/flex, sizing, arbitrary values like `h-[500px]`, `/NN` color alphas via `rgb(var(--x) / a)`, `sm:`/`md:`/`lg:` breakpoints at 640/768/1024px, `hover:`, `dark:` (`.dark` ancestor), `disabled:`), plus `@keyframes pulse`, per-side `border-style` so width-only border utilities are visible, and `border-l-primary/secondary/accent`.
   The block is **generated**, not hand-maintained; if you add new utility class names to a page they will need a rule (or write semantic CSS).

**Verified (production build, headless Chromium, 1280px light mode):** `npm run build` ✅ · `npm run typecheck` ✅ · zone page is a true 12-col grid with a 498px map, other pages' grids resolve to 3 columns, `text-muted-foreground` = `rgb(90,110,100)`, zero console/page errors on all 7 routes. Before/after screenshots compared.

**Known, deliberately not changed (design/out of scope):**
- Dead code: `Dashboard`, `ChatPanel`, `CalibrationModal`, `PlotForm`, `CropPicker`, `SoilPicker`, `MapCropPicker`, `charts`, `ui` are not imported by any route; their ~100 semantic classes (`hero`, `modal`, `mbar`…) have no CSS. Irrelevant unless those components are revived. A few of their rules (`.typeahead-option`, `.map-hint`) also use `rgb(var(--text|--dim))` against `rgba()` vars and would be invalid.
- Selected crop row on the zone page uses `text-primary-foreground` (white in light mode) on a pale tint: low contrast in light mode. Authored design, left as is.
- Leaflet default marker icon image is broken (bundler asset-path issue, not CSS); OSM tiles couldn't load in the sandbox (no outbound access), so tiles weren't visually verified.
- Nav has no mobile menu: below ~768px the main links overflow horizontally (Login/Legal hide as intended).
- Dark mode was not visually reviewed; only light mode was screenshotted. Smoke test and deploy still pending.

### Microtask 4 — Design overhaul (`app/globals.css` only) — ✅ COMPLETE

**Files changed:** `app/globals.css` (+ this HANDOFF.md). No components, pages or `layout.tsx` touched. (Note: this log has no Microtask 3 entry; none was supplied.)

**New look:** sage · moss · terracotta · warm neutrals.
- **Light:** warm ivory page (`247 245 238`), near-white raised clay surfaces (`255 254 251`), moss primary (`62 120 52`), sage secondary, terracotta accent (`178 86 54`), ochre warning. Soft warm-tinted shadows with a white highlight from top-left. Two faint washes (moss top-left, terracotta top-right) on the page background.
- **Dark:** lifted forest charcoal (`23 28 24`), warm paper text (`235 234 223`), fresh-leaf primary (`142 196 108`), warm-clay accent. No black, no muddy green; shadows are deep but highlights are kept low.
- Font unchanged (Sora).

**Tokens** — RGB *triples* so alpha composes (`rgb(var(--primary) / 0.12)`). Defined in both `:root` and `.dark`: `--background --foreground --primary --secondary --accent --destructive --warning --border --ring --muted --text` (+ `-foreground` pairs, `--card --popover --input --muted-foreground --dim`, and new `--surface`, `--surface-2` for raised/sunken fills). Shadow tokens (`--shadow-raise`, `-raise-lg`, `-btn`, `-press`, `-inset`, `-primary`, `-soft`, `-pop`) and `--glass-*` are theme-aware too.
- **Rule:** use `rgb(var(--x))`, never `var(--x)` alone. Zero hex/rgba literals remain in the file.
- `--muted` is now a quiet *fill* (tint). Muted *text* is `--muted-foreground` (this fixes older rules that used `--muted` as text).
- `--emergency` / `--safety` were removed; the dead semantic rules that used them now use `--primary`.

**Clay utilities (all token-driven):** `.clay`, `.clay-pressed`, `.clay-elevated`, `.clay-input`, `.clay-btn`, `.clay-btn.primary`, `.clay-card`, `.clay-toggle`, `.clay-toggle-thumb(.checked)`, `.glass-panel`, `.leaf-gradient`.
- Default padding on `.clay-input/.clay-btn/.clay-card` uses `:where()` (zero specificity) so `px-*/py-*/pl-*` utilities win, like Tailwind.
- Utilities are now **after** components so `bg-primary` on a `.clay` element actually applies (before, `.clay` overrode it, e.g. the nav logo).
- Added Tailwind-preflight equivalents in `:where()` (heading/p/ul/button/anchor resets, `svg{vertical-align:middle}`), a visible `:focus-visible` ring, `::selection`, thin scrollbars, `prefers-reduced-motion`.
- Removed the global `* { transition }` (it made every hover sluggish); transitions are now on the clay components.

**CSS-only workarounds for component markup** (all in section 6 of the file, each commented; delete when the component is fixed):
1. Three inline dots use `background: var(--primary)` (invalid with triples) → `[style*="var(--primary)"]` re-states it validly (and adds spacing).
2. Zone-card score bar puts a `text-*` class on a fill that needs a background → `.overflow-hidden > .h-full.transition-all { background-color: currentColor }`. Fix in component: use `bg-*`.
3. Selected crop row uses `text-primary-foreground` on a pale tint (white-on-pale) → forced to normal ink.
4. `.map-section` was a fixed 320px `overflow:hidden` box wrapped around the **whole** map selector (toolbar + 500px map + zone list), clipping the map to ~170px. It is now a plain wrapper (`min-height` only).
5. Landing hero: stats card is `absolute bottom-0` over the CTA buttons → hero section gets bottom padding (12rem desktop / 28rem phone) and the card is lifted 1.5rem. Stats divider cells (`md:border-l md:border-y`) drew stray horizontal rules → vertical dividers only.
6. Nav theme toggle renders the literal text "🌙/☀" and wraps → CSS shows one icon for the current theme.
7. Nav active pill: `bg-primary` + `clay-pressed` looked smudgy → crisp glow instead.
8. Leaflet: container/popup/zoom/attribution follow the theme; dark mode dims tiles. Selectors are prefixed with `html` because Leaflet's stylesheet loads later at equal specificity.

**Verified:** `npm run build` ✅ (10 pages) · `npm run typecheck` ✅ · production server, headless Chromium: 7 routes × 2 themes (14 renders) → correct `<body>` colours, **zero page errors, zero horizontal overflow at 1280px**; real toggle click flips light↔dark correctly. All 11 required variables present in `:root` and `.dark`; all 11 required classes present. WCAG contrast computed from the file's own tokens: every text pair ≥ 4.5:1 in both themes (primary text on page, button text on primary/accent/destructive/warning, muted text on page/surface/sunken), border ≥ 1.15:1.

**Known / deliberately not changed (needs component edits — out of scope):**
- **Nav has no mobile menu:** at 390px the nav links overflow horizontally (the only overflow source on the site).
- OSM tiles and unpkg Leaflet CSS could not load in the sandbox (no outbound access) → map tiles not visually verified; Leaflet's default marker icon is broken (bundler asset path, not CSS). Map rectangle colours are hard-coded hex in `map-rectangle-selector.tsx` and the `border-l-${…}` classes are built dynamically.
- `app/layout.tsx` `viewport.themeColor` is still the old `#07110c`; set it to the new background (`#f7f5ee` light / `#171c18` dark).
- `ThemeProvider` has a flash of light theme before the saved dark theme applies (inline script in `<head>` would fix it).
- Dead components (`Dashboard`, `ChatPanel`, `CalibrationModal`, `PlotForm`, `CropPicker`, `SoilPicker`, `MapCropPicker`, `charts`, `ui`) still have ~100 semantic classes (`hero`, `modal`, `mbar`…) with no CSS. Irrelevant unless revived. The few semantic rules that exist (`.typeahead-*`, `.data-card`, `.field`, `.map-*`) are now themed and valid.
- Landing hero `h1` carries `clay-pressed`; CSS neutralises the inset for headings. Remove the class in the component when convenient.
- Utility classes are a hand-maintained plain-CSS layer: new Tailwind-style class names in a page need a rule (or write semantic CSS).

### Microtask 5 — Replace dropdowns with type-in + data cards — ✅ COMPLETE

**Files changed:** `components/CropPicker.tsx`, `components/SoilPicker.tsx`, `app/plots/[id]/page.tsx` (+ new `components/Typeahead.tsx`, one-word `export` in `lib/irrigation.ts`, appended CSS block in `app/globals.css`, this HANDOFF.md).

**What it does**
- Both pickers are a text input that filters an inline list of **option cards** (icon/emoji, name, and stat chips: water need mm, radiation, salinity dS/m, root depth m, trigger % for crops; available water mm/m, drainage, irrigation rhythm for soils). Clicking an option selects it and a **data-card summary** appears below. Soil also shows a "root-zone store" card (AWC × crop root depth, same clamp as `rootZoneMm`) when a crop is chosen.
- Search matches EN/FR/AR names and varieties for crops (`blé`, `زيتون`, `water` → watermelon all work) and name/note/region for soils.
- Shared `components/Typeahead.tsx`: ARIA combobox/listbox, ↑/↓/Enter/Esc, clear button, "n matches" live region, selected row has a check mark. The list renders **inline** (not an overlay), so no clipping and it works on touch.
- **No `<select>` anywhere.** Growth stage and water source (new on the zone page) are segmented radio buttons.
- **Wired into `/plots/[id]`:** `onChange` writes `cropId` / `soil` to the zone (localStorage), which re-runs the verdict (debounced 400 ms) and recomputes the irrigation call immediately.

**Bugs fixed on the way**
- Old pickers closed their list on `onBlur` *before* the option's click fired, so clicking an option could silently do nothing. Fixed with `onMouseDown` preventDefault + widget-level blur check.
- Old zone page had its **own copy of the crop table** with different numbers than `lib/crops.ts` (e.g. date palm 1500–2500 mm vs 900–1200 mm). It now uses `lib/crops.ts` only, so the cards, the verdict and the irrigation trigger agree.
- Old crop list on the zone page was a button list of all crops (a dropdown in disguise) and the soil/stage cards were read-only.

### Microtask 6 — Multi-zone management UI — ✅ COMPLETE

**Files changed:** `app/plots/page.tsx`, `app/plots/[id]/page.tsx` (+ new `lib/zones.ts`, CSS block, this HANDOFF.md).

**Data model.** `lib/zones.ts` keeps zones in `localStorage` key `saqi-zones-v1` (per browser, like the demo login). A `Zone` is a Plot whose `cropId` may be `null`. First visit seeds the 3 demo zones; once the key exists (even `[]`) nothing is re-seeded, so deleting everything sticks. Stored JSON is sanitised on read. Zones are pushed to the server with `POST /api/plots` only when they have a crop, before calling the existing verdict / forecast / readings routes.

**List (`/plots`)** — card per zone: crop emoji, name, crop, coords, live score + bar (tone matches the 78/62/45 label thresholds), and actions **Open** (link to `/plots/[id]`), **Edit** (inline rename, Enter/Esc), **Delete** (two-step confirm). **Add zone** creates `Zone N` at default coords (34.85, 5.73) with no crop and opens its detail page. Scores come from the real verdict engine and are cached on the zone with a fingerprint of their inputs; a card only fetches when its cached verdict is missing or stale, sequentially. Empty state when no zones remain.

**Detail (`/plots/[id]`)** — that zone's map (drag the rectangle → lat/lon saved), crop picker, soil picker, stage + water source, **live verdict card** (score, label, headline, four factors with detail, actions, data source), **irrigation call**, rename, delete (two-step, then back to `/plots`). Unknown / deleted ids show "Zone not found" (the old "fall back to zone-1" behaviour is gone). On mobile the columns flatten in the order map → crop → soil → conditions → verdict → irrigation → delete.

**Irrigation call.** Recomputed in the browser with `decideIrrigation` from the zone's latest probe reading + forecast, so it reacts instantly to crop/soil/stage edits. Readings refresh every 30 s. With no readings the card says so, shows the crop's trigger %, the plot ID to point the Wokwi node at, and a **Load demo readings** button (`/api/replay`, labelled "demo replay" in the UI).

**Behaviour changes to be aware of**
- The three demo zones used to show *hard-coded* scores (65/82/71) and a fake irrigation decision. They now show real engine output (e.g. 65 / 69 / 54 with the bundled seed climate), so the date palm and wheat numbers differ from the old demo values.
- Zones are **browser-local**. Deleting a zone does not delete its server-side plot or readings (there is no delete API); harmless, but it will linger in MongoDB if used.
- With no `MONGODB_URI`, the server store is in-memory; on Vercel serverless the plot POST and the following GET can land on different instances. Prod has `MONGODB_URI` set, so it is fine there.

**Verified:** `npm run typecheck` ✅ · `npm run build` ✅ (10 pages; `/plots` static, `/plots/[id]` dynamic) · production server + headless Chromium end-to-end script, **54/54 checks**: seeded list + live scores cached; no `<select>` on list or detail; focus opens all 10 crops; filter by `blé` / `زيتون` / variety; empty state; click, ↑↓+Enter, Enter-picks-first, Esc; selection persists and the server verdict is for the new crop; soil click → AWC / root-zone card; stage control updates the trigger card; irrigation empty state → demo readings → decision; Add zone (blank, default coords, not synced to server); rename + delete persist across reload; delete from detail; deleted/unknown id → not found; delete-all does not reseed; mobile order; no horizontal overflow from page content at 390 px; zero page/console errors. Light + dark screenshots reviewed.

**Not verified / not done**
- Sandbox has no outbound network: NASA POWER fell back to the bundled seed (the card says "offline seed data"), Open-Meteo was unavailable (the irrigation card says "forecast unavailable, assuming no rain"), and map tiles didn't load. Live-API behaviour is untested here.
- Not committed, pushed or deployed; `node scripts/smoke.mjs` not run (needs a deploy).
- **Nav still overflows horizontally below ~768 px** (194 px at 390 px on every page, including untouched `/research`). Known from Microtask 4; page content itself does not overflow.
- Map component unchanged: Leaflet marker icon is still broken, and a map-drawn *second* rectangle is not saved (a zone stores one location, from the first rectangle's centre).
- `CropPicker` / `SoilPicker` are no longer dead code; their old classes (`futuristic-panel`, `eyebrow small`, …) are gone. New styles are a semantic-class block at the end of `globals.css` ("MICROTASKS 5 + 6") — no new Tailwind-style names, so the hand-maintained utility layer needs no changes.

### Microtask 7 — Map rectangle selector polish — ✅ COMPLETE

**Files changed:** `components/map-rectangle-selector.tsx` (full rewrite).

**What was broken and fixed:**
1. **Drag-to-draw didn't work.** The old code used `useMapEvent("click")` to start and `useMapEvent("dragend")` to finish — but `dragend` fires when the map *pans*, not when a rectangle draw completes. Replaced with a `DrawController` component that attaches raw `mousedown`/`mousemove`/`mouseup` listeners to the Leaflet container. While drawing: `map.dragging.disable()` + `cursor: crosshair`. On mouseup: rectangle is created (ignoring clicks < ~10 m).
2. **Live preview rectangle.** `tempRect` was never updated during drawing. Now `tempBounds` state updates on every `mousemove` while `drawStart` is set, rendering a dashed grey preview `Rectangle`.
3. **Dynamic `border-l-${...}` class.** The zone-list cards used template-literal class names (`border-l-primary`, `border-l-secondary`, `border-l-accent`) which don't exist as static CSS rules. Replaced with inline `style={{ borderLeft: \`3px solid ${rect.color}\` }}`.
4. **Popup coordinates.** Now shows both NW and SE corners with `toFixed(4)` in monospace font.
5. **Zone list coords.** Shows full bounds (`NW → SE`) instead of just one point.
6. **Removed unused `useMapEvent` import** and the dead `MapEventHandlers` component.

**Verified:** `npm run typecheck` ✅ · `npm run build` ✅ (10 pages).

### Microtask 8 — Page layout refinement (anti-slop) — ✅ COMPLETE

**Files changed:** `components/nav.tsx`, `app/layout.tsx`.

**Nav (`components/nav.tsx`):**
- **Theme toggle fixed.** Was rendering literal text `"🌙/☀️"` (which wrapped in a 36px button). Now uses lucide `Sun`/`Moon` icons that swap based on `theme` state. CSS workaround in `globals.css` (section 6, item 6) can be removed.
- **Mobile menu added.** Below 768px the nav links overflowed horizontally (194px overflow at 390px). Now a hamburger button (`Menu`/`X` icons) toggles a vertical dropdown with all links (primary + Login/Legal). Desktop layout unchanged.
- **Visual separator** (`w-px h-6 bg-border`) between primary nav and secondary (Login/Legal).
- Extracted a `NavLink` component to avoid repeating the active/inactive class logic.

**Layout (`app/layout.tsx`):**
- `viewport.themeColor` updated from old `#07110c` to new light background `#f7f5ee`.

**Verified:** `npm run typecheck` ✅ · `npm run build` ✅ (10 pages).

### Microtask 9 — Elevate AI chat responses — ✅ ALREADY DONE (in prior session)

**Files:** `lib/chat.ts`.

The system prompt in `buildSystemPrompt()` already says: *"Be thorough and detailed — give numbers, reasoning, and actionable next steps. Aim for 120-200 words unless the user asks for brevity."* The local deterministic engine already produces 120–200 word responses grounded in plot context (coordinates, crop, verdict score, factor breakdown, probe readings, forecast) in all three languages (EN/FR/AR). No changes needed.

### Microtask 10 — Plant API integration — ✅ COMPLETE

**Files changed:** `app/research/page.tsx`.

**What changed:**
- **Expanded seed data** from 5 to 10 crops matching `lib/crops.ts` (added olive, watermelon, pepper, barley, citrus). Each seed now includes `water_need_mm`, `salinity_ece`, and `root_depth_m` from the scoring engine.
- **Search improvements:** shows result count and source badge ("OpenPlantDB" vs "local seeds"). Falls back to local seeds filtered by name/family/genus when the API is unreachable or returns empty. Clear button to dismiss results.
- **Plant cards** now show: image (with onError fallback to Leaf icon), scientific name (italic), family · genus, and stat chips (water need mm, salinity dS/m, duration, edible/ornamental). "Add as zone" button.
- **Managed zone cards** now show water need and salinity in the data grid alongside family and type, plus synonym count in the footer.
- **Page layout** switched from utility-class markup (`min-h-screen px-6 py-8` etc.) to the semantic `zpage`/`zpage-inner`/`zhead` classes from the Microtask 5+6 CSS block, for consistency with `/plots`.
- Removed unused `useTheme` import and `TREFLE_TOKEN` constant.

**Verified:** `npm run typecheck` ✅ · `npm run build` ✅ (10 pages; `/research` grew from 4.82 kB to 5.79 kB).

### Microtask 11 — Login + legal + security polish — ✅ ALREADY COMPLETE (reviewed)

**Files:** `app/login/page.tsx`, `app/legal/page.tsx`.

Reviewed both pages — all requirements met:
- **Login:** demo creds (`demo@saqi.dz/demo123`, `farmer@saqi.dz/agri2026`) stored in `localStorage` only. Explicit disclosure: *"For the CS club hackathon — localStorage demo auth, not production security."*
- **Legal:** all four sections present — (1) Algeria Executive Decree 20-254 amended by 25-311 + 2026 Finance Law (Law 25-17) 6-year tax exemption + startup.dz portal, (2) Law 18-07 personal data + data handling notices, (3) demo disclosure (emulated probe via Wokwi potentiometer, synthetic replay data, no accuracy/yield guarantees), (4) contact.
- No changes needed.

**Verified:** `npm run typecheck` ✅ · `npm run build` ✅.
