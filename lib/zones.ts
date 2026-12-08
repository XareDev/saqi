import type {
  Calibration,
  Forecast,
  GrowthStage,
  Plot,
  Reading,
  SoilType,
  Verdict,
  WaterSource,
} from "./types";

/**
 * Client-side zone store (localStorage) + thin wrappers over the existing
 * /api/plots/* routes. A "zone" is a Plot whose crop may not be chosen yet.
 *
 * Everything here is browser-only: call it from effects / event handlers,
 * never during render on the server.
 */

export const DEFAULT_LAT = 34.85;
export const DEFAULT_LON = 5.73;

const STORAGE_KEY = "saqi-zones-v1";
const DEFAULT_CALIBRATION: Calibration = { dry: 3500, wet: 1200 };

const SOILS: SoilType[] = ["sandy", "loam", "clay", "calcareous"];
const STAGES: GrowthStage[] = ["seedling", "vegetative", "flowering", "maturity"];
const SOURCES: WaterSource[] = ["irrigated", "rainfed"];

export interface ZoneVerdict {
  score: number;
  label: string;
  headline: string;
  /** Fingerprint of the inputs this verdict was computed from. */
  inputsKey: string;
  at: number;
}

export interface Zone {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** null until the user picks a crop. */
  cropId: string | null;
  soil: SoilType;
  stage: GrowthStage;
  waterSource: WaterSource;
  ec: number | null;
  calibration: Calibration;
  createdAt: number;
  updatedAt: number;
  verdict: ZoneVerdict | null;
}

/** Fields that change the verdict. If none changed, a cached verdict is valid. */
export function inputsKey(z: Zone): string {
  return [
    z.cropId ?? "none",
    z.soil,
    z.waterSource,
    z.ec ?? "x",
    z.lat.toFixed(3),
    z.lon.toFixed(3),
  ].join("|");
}

export function newZoneId(): string {
  return `zone-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export function createBlankZone(existing: Zone[]): Zone {
  const taken = new Set(existing.map((z) => z.name));
  let n = existing.length + 1;
  while (taken.has(`Zone ${n}`)) n += 1;
  const now = Date.now();
  return {
    id: newZoneId(),
    name: `Zone ${n}`,
    lat: DEFAULT_LAT,
    lon: DEFAULT_LON,
    cropId: null,
    soil: "loam",
    stage: "vegetative",
    waterSource: "irrigated",
    ec: null,
    calibration: { ...DEFAULT_CALIBRATION },
    createdAt: now,
    updatedAt: now,
    verdict: null,
  };
}

function demoZones(): Zone[] {
  const now = Date.now();
  const base = { createdAt: now, updatedAt: now, verdict: null } as const;
  return [
    {
      ...base,
      id: "zone-1",
      name: "Tomato Zone — Biskra",
      lat: 34.85,
      lon: 5.73,
      cropId: "tomato",
      soil: "loam",
      stage: "vegetative",
      waterSource: "irrigated",
      ec: 2.1,
      calibration: { dry: 3200, wet: 1200 },
    },
    {
      ...base,
      id: "zone-2",
      name: "Date Palm Zone — El Oued",
      lat: 33.37,
      lon: 6.86,
      cropId: "date-palm",
      soil: "sandy",
      stage: "vegetative",
      waterSource: "irrigated",
      ec: 3.5,
      calibration: { dry: 3300, wet: 1100 },
    },
    {
      ...base,
      id: "zone-3",
      name: "Durum Wheat Zone — Adrar",
      lat: 27.87,
      lon: -0.29,
      cropId: "durum-wheat",
      soil: "sandy",
      stage: "vegetative",
      waterSource: "rainfed",
      ec: 1.8,
      calibration: { dry: 3100, wet: 1000 },
    },
  ];
}

const finite = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

/** Defensive read: stored JSON can be from an older build or hand-edited. */
function sanitize(raw: unknown): Zone | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<Zone>;
  if (typeof r.id !== "string" || r.id.length < 3) return null;
  const now = Date.now();
  const v = r.verdict;
  return {
    id: r.id,
    name: typeof r.name === "string" && r.name.trim() ? r.name.slice(0, 80) : "Untitled zone",
    lat: Math.min(90, Math.max(-90, finite(r.lat, DEFAULT_LAT))),
    lon: Math.min(180, Math.max(-180, finite(r.lon, DEFAULT_LON))),
    cropId: typeof r.cropId === "string" && r.cropId ? r.cropId : null,
    soil: SOILS.includes(r.soil as SoilType) ? (r.soil as SoilType) : "loam",
    stage: STAGES.includes(r.stage as GrowthStage) ? (r.stage as GrowthStage) : "vegetative",
    waterSource: SOURCES.includes(r.waterSource as WaterSource)
      ? (r.waterSource as WaterSource)
      : "irrigated",
    ec: typeof r.ec === "number" && Number.isFinite(r.ec) ? r.ec : null,
    calibration:
      r.calibration &&
      Number.isFinite(r.calibration.dry) &&
      Number.isFinite(r.calibration.wet) &&
      r.calibration.dry - r.calibration.wet >= 50
        ? { dry: r.calibration.dry, wet: r.calibration.wet }
        : { ...DEFAULT_CALIBRATION },
    createdAt: finite(r.createdAt, now),
    updatedAt: finite(r.updatedAt, now),
    verdict:
      v &&
      typeof v.score === "number" &&
      typeof v.label === "string" &&
      typeof v.inputsKey === "string"
        ? {
            score: v.score,
            label: v.label,
            headline: typeof v.headline === "string" ? v.headline : "",
            inputsKey: v.inputsKey,
            at: finite(v.at, now),
          }
        : null,
  };
}

/**
 * Reads all zones. On the very first visit (key absent) the three demo zones
 * are seeded. Once the key exists — even as "[]" — nothing is re-seeded, so
 * deleting every zone sticks.
 */
export function loadZones(): Zone[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      const seeded = demoZones();
      saveZones(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitize).filter((z): z is Zone => z !== null);
  } catch {
    return [];
  }
}

export function saveZones(zones: Zone[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(zones));
  } catch {
    /* storage full or blocked (private mode): the UI keeps working in memory */
  }
}

/** Applies a patch to one stored zone and returns the updated list. */
export function patchZone(id: string, patch: Partial<Zone>): Zone[] {
  const zones = loadZones().map((z) =>
    z.id === id ? { ...z, ...patch, id: z.id, updatedAt: Date.now() } : z,
  );
  saveZones(zones);
  return zones;
}

export function addZone(zone: Zone): Zone[] {
  const zones = [zone, ...loadZones()];
  saveZones(zones);
  return zones;
}

export function removeZone(id: string): Zone[] {
  const zones = loadZones().filter((z) => z.id !== id);
  saveZones(zones);
  return zones;
}

export function getStoredZone(id: string): Zone | null {
  return loadZones().find((z) => z.id === id) ?? null;
}

/** A zone with a crop is a valid Plot for the scoring / irrigation engines. */
export function zoneToPlot(z: Zone): Plot | null {
  if (!z.cropId) return null;
  return {
    id: z.id,
    name: z.name,
    lat: z.lat,
    lon: z.lon,
    cropId: z.cropId,
    waterSource: z.waterSource,
    soil: z.soil,
    stage: z.stage,
    ec: z.ec,
    calibration: z.calibration,
    createdAt: z.createdAt,
    updatedAt: z.updatedAt,
  };
}

/* ------------------------------ API wrappers ------------------------------ */

async function json<T>(res: Response, what: string): Promise<T> {
  if (!res.ok) throw new Error(`${what} failed (${res.status})`);
  return (await res.json()) as T;
}

/** Pushes the zone to the server store so the verdict/readings routes see it. */
export async function syncZone(z: Zone, signal?: AbortSignal): Promise<void> {
  const plot = zoneToPlot(z);
  if (!plot) throw new Error("Pick a crop first");
  await json(
    await fetch("/api/plots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(plot),
      signal,
    }),
    "Saving zone",
  );
}

/** GET only: the zone must already be synced (see syncZone). */
export async function getZoneVerdict(z: Zone, signal?: AbortSignal): Promise<Verdict> {
  return json<Verdict>(
    await fetch(`/api/plots/${encodeURIComponent(z.id)}/verdict`, {
      cache: "no-store",
      signal,
    }),
    "Verdict",
  );
}

/** Sync + verdict in one call, for callers that only need the score. */
export async function fetchZoneVerdict(z: Zone, signal?: AbortSignal): Promise<Verdict> {
  await syncZone(z, signal);
  return getZoneVerdict(z, signal);
}

export async function fetchZoneForecast(z: Zone, signal?: AbortSignal): Promise<Forecast> {
  const body = await json<{ forecast: Forecast }>(
    await fetch(`/api/plots/${encodeURIComponent(z.id)}/forecast`, {
      cache: "no-store",
      signal,
    }),
    "Forecast",
  );
  return body.forecast;
}

export async function fetchZoneReadings(z: Zone, signal?: AbortSignal): Promise<Reading[]> {
  const body = await json<{ readings: Reading[] }>(
    await fetch(`/api/plots/${encodeURIComponent(z.id)}/readings?hours=48`, {
      cache: "no-store",
      signal,
    }),
    "Readings",
  );
  return body.readings;
}

/** Demo-only: writes a synthetic 48 h drying curve for this zone. */
export async function replayZoneReadings(z: Zone): Promise<void> {
  await syncZone(z);
  await json(
    await fetch("/api/replay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plotId: z.id, scenario: "drydown" }),
    }),
    "Replay",
  );
}

export function verdictToSummary(v: Verdict, z: Zone): ZoneVerdict {
  return {
    score: Math.round(v.score),
    label: v.label,
    headline: v.headline,
    inputsKey: inputsKey(z),
    at: Date.now(),
  };
}

/** Colour tone for a 0–100 score; thresholds mirror the verdict labels in scoring.ts. */
export function scoreTone(score: number | null | undefined): "good" | "ok" | "bad" | "none" {
  if (score == null) return "none";
  if (score >= 62) return "good";
  if (score >= 45) return "ok";
  return "bad";
}
