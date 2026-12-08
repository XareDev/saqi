# Saqi — plot-level crop verdicts

**Is this soil smartly put for this crop?** Saqi turns 25 years of NASA POWER climate normals into a planting verdict, then corrects it with a live root-zone moisture probe. Coordinates in, decision out.

Built for the CS club hackathon — Next.js · NASA POWER (open) · Open-Meteo · Wokwi ESP32 field node · no API keys required.

**Repo:** https://github.com/XareDev/saqi
**Live demo:** https://saqi-blond.vercel.app

## What it does

1. **Pick a plot** — choose a region (Biskra, El Oued, Adrar, etc.) or enter custom latitude/longitude.
2. **Pick a crop** — 10 Algerian crops (tomato, date palm, durum wheat, potato, onion, olive, watermelon, pepper, barley, citrus).
3. **Get a verdict** — temperature, water balance, solar resource, and salinity scored against 40-year normals. Weighted to 100.
4. **Get an irrigation call** — the ESP32 probes post raw ADC to `/api/readings`, the server converts to available water via two-point calibration, and returns irrigate/delay/hold with minutes and a reason.
5. **Ask Saqi** — context-aware chatbot (English / French / Arabic) grounded in the plot's verdict, forecast, and last probe decision.

## Live demo

Deployed: **https://saqi-blond.vercel.app**

### 60-second demo script

1. Open the app. Default plot: Biskra — Ziban, tomato.
2. Click **Run analysis**. The verdict ring and four factor bars fill in from NASA normals.
3. Move the **Simulate probe** slider down (wet → dry). Click **Send reading**. The irrigation decision flips to "irrigate" with a duration and reason.
4. Click **Replay 48h** → the moisture chart draws a drying curve and an alert fires.
5. Open **Calibrate** → two-point dry/wet ADC changes the moisture %.
6. Ask the chatbot: *"Why this score?"* → it breaks down the weakest factor.
7. Open the Wokwi sketch (below) → same endpoint, real firmware, emulated probe.

## Contracts (shared with the Wokwi sketch)

### POST `/api/readings`
Body: `{ plotId: string, raw: number, ts?: number }`
Response:
```json
{
  "plotId": "plot-biskra-tomato",
  "raw": 2800,
  "moisturePct": 42.3,
  "action": "irrigate",
  "irrigate": true,
  "durationMin": 90,
  "reason": "Root zone at 42.3% is below the 38% trigger...",
  "triggerPct": 38,
  "rainNext48h": 0,
  "et0": 4,
  "deficitMm": 18,
  "nextCheckHours": 12,
  "ts": 1733683200000
}
```
This is the endpoint the Wokwi ESP32 posts to. CORS-enabled; `OPTIONS` preflight returns 204.

### GET `/api/plots/:id/verdict`
Query: optional `name`, `lat`, `lon`, `cropId`.
Response: `{ score, label, factors[], actions[], window, climate, meta }`.

### GET `/api/plots/:id/readings?hours=48`
Response: `{ plotId, hours, readings[] }`.

### GET `/api/plots/:id/forecast`
Response: `{ plotId, forecast: { days[], rainNext48h, et0Today, available, source } }`.

### GET `/api/health`
Response: `{ ok: true, service: "saqi", time: "..." }`.

### POST `/api/replay`
Body: `{ plotId, scenario: "drydown" | "rain" }`. Writes a believable 48-hour moisture curve — stage-safety fallback if Wokwi or venue Wi-Fi fails.

### POST `/api/plots`
Body: Plot JSON (see `lib/types.ts`). Creates or upserts a plot.

## Local development

```bash
# install
npm install

# typecheck
npm run typecheck

# build
npm run build

# dev server
npm run dev      # http://localhost:3000

# smoke test against a running server
BASE=http://localhost:3000 node scripts/smoke.mjs
```

No `.env` is required for a local demo. The app falls back to an in-memory store and a deterministic chatbot engine when `MONGODB_URI` / `OPENAI_API_KEY` are absent. See `.env.example` for optional overrides.

## Wokwi field node

`wokwi/sketch.ino` is real ESP32 firmware. A potentiometer on GPIO 34 emulates the capacitive probe; GPIO 2 drives a red LED (relay indicator). Every loop it POSTs `{ plotId, raw }` to `/api/readings` and acts on the server's decision.

See `wokwi/README.md` for wiring, diagram.json paste-in, and the caveats to say out loud in the demo (emulated probe, `setInsecure()`, no device auth).

## Deployment

```bash
# deploy to Vercel (public URL required — Wokwi cannot reach localhost)
npx vercel --prod
```

Set `NEXT_PUBLIC_APP_URL` to the deployed HTTPS URL so the Wokwi sketch and the dashboard's node line point at the live API. The app works without `MONGODB_URI` (in-memory store) on serverless.

## Three jury questions (and answers)

**Why would a farmer pay?**
Water and pump energy saved. Saqi tells you *when* and *how long* to irrigate from the actual root zone, not a regional forecast. Benchmark: Nokia's Djezzy pilot cut water use 40% per line with payback under two years.

**Why not NASA data alone?**
NASA POWER's grid is ½° × ⅝° (about 9 km with SMAP) — one number for a whole region. The probe sits in the actual root zone and corrects the satellite. Satellite climate + sensor truth.

**Who else does this?**
Large-farm pivot players (Q-Farming, NoorAgri) serve big operations. Saqi sells per hectare per season to greenhouse and small-palm operators they skip, through cooperatives and input retailers. Algeria's startup law 20-254 gives certified startups tax incentives.

## Simulation disclosure

The firmware is real and flashes to a physical ESP32 with a capacitive probe. The soil probe is emulated in Wokwi (potentiometer on GPIO 34). Replay data is labelled `"source": "replay"` in the alerts and telemetry. We make no accuracy claim for the emulated signal.

## Data

- NASA POWER: `T2M`, `T2M_MAX`, `T2M_MIN`, `PRECTOTCORR`, `ALLSKY_SFC_SW_DWN`, `RH2M` — 25-year meteorological climatology, open (CC BY 4.0). Falls back to embedded climate seeds if the API is unreachable.
- Open-Meteo: 7-day forecast (precipitation, ET₀, temperatures) — open (CC BY 4.0).

## API keys (all optional)

| Key | Purpose | Get it |
|-----|---------|--------|
| `MONGODB_URI` | Persistent storage on Vercel. Omit → in-memory store (fine for demos). | mongodb.com/cloud/atlas |
| `OPENAI_API_KEY` | Real LLM behind `/api/chat`. Omit → deterministic local engine. | platform.openai.com/api-keys |
| `OPENAI_MODEL` | Model name (default `gpt-4o-mini`). | — |
| `OPENAI_BASE_URL` | Custom OpenAI-compatible endpoint. | — |
| `NEXT_PUBLIC_APP_URL` | Public URL used by Wokwi sketch + UI. Set after deploy. | — |

No key is needed for NASA POWER or Open-Meteo — both are free and open.

## Project structure

```
app/api/          # route handlers: /api/readings, /api/plots, /api/chat, verdict, forecast, replay, health
lib/              # scoring, irrigation, power (NASA/Open-Meteo fetch), store (memory/MongoDB), types, crops
components/       # Dashboard, PlotForm, ChatPanel, CalibrationModal, charts, ui icons
wokwi/            # sketch.ino, diagram.json, README wiring notes
scripts/          # fetch-seeds.mjs, smoke.mjs (end-to-end test)
```

## Team split (2 people, 6 hours)

- **Person A (API + deploy):** Next.js/MongoDB scaffold, `/api/readings`, NASA POWER fetch + cache, crop table + scoring engine, Wokwi sketch, replay fallback, final deploy check from mobile data.
- **Person B (UI + pitch):** design shell, plot form + verdict card, moisture chart, calibration screen, chatbot panel, swap mocks for real, README, 5-slide pitch.

Commit at the end of every block. Integrate at hour 3; swap mocks for real at hour 4; freeze at hour 5.
