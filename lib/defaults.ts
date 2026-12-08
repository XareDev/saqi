import { CROPS } from "./crops";
import type {
  Calibration,
  GrowthStage,
  Plot,
  SoilType,
  WaterSource,
} from "./types";

export interface Region {
  name: string;
  lat: number;
  lon: number;
  note: string;
}

export const REGIONS: Region[] = [
  { name: "Biskra — Ziban", lat: 34.85, lon: 5.73, note: "Date palms, tunnel tomatoes" },
  { name: "El Oued — Souf", lat: 33.37, lon: 6.86, note: "Pivot potatoes, Ghars palms" },
  { name: "Adrar — Touat", lat: 27.87, lon: -0.29, note: "Deglet Nour, hyper-arid" },
  { name: "Tipaza — Mitidja", lat: 36.59, lon: 2.45, note: "Coastal citrus and vegetables" },
  { name: "Sétif — high plains", lat: 36.19, lon: 5.41, note: "Durum wheat, barley" },
  { name: "Oran — coastal", lat: 35.7, lon: -0.63, note: "Horticulture, citrus" },
  { name: "Ghardaïa — M'zab", lat: 32.49, lon: 3.67, note: "Oasis palms, dates" },
  { name: "Constantine", lat: 36.36, lon: 6.61, note: "Cereals, olives" },
];

export const DEFAULT_PLOT_ID = "plot-biskra-tomato";

const DEFAULT_CALIBRATION: Calibration = { dry: 3500, wet: 1200 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function num(value: unknown, fallback: number): number {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function sanitizeId(value: unknown): string {
  const raw = typeof value === "string" ? value : "";
  const clean = raw.toLowerCase().replace(/[^a-z0-9-_.]/g, "-").slice(0, 64);
  return clean.length >= 3 ? clean : DEFAULT_PLOT_ID;
}

export function makePlot(input: Partial<Plot> = {}): Plot {
  const now = Date.now();
  const cropId = CROPS.some((c) => c.id === input.cropId)
    ? (input.cropId as string)
    : "tomato";

  const dry = clamp(num(input.calibration?.dry, DEFAULT_CALIBRATION.dry), 0, 4095);
  const wet = clamp(num(input.calibration?.wet, DEFAULT_CALIBRATION.wet), 0, 4095);

  return {
    id: sanitizeId(input.id),
    name: (input.name ?? "Biskra — Ziban").toString().slice(0, 80),
    lat: clamp(num(input.lat, 34.85), -90, 90),
    lon: clamp(num(input.lon, 5.73), -180, 180),
    cropId,
    waterSource: oneOf<WaterSource>(input.waterSource, ["irrigated", "rainfed"], "irrigated"),
    soil: oneOf<SoilType>(input.soil, ["sandy", "loam", "clay", "calcareous"], "sandy"),
    stage: oneOf<GrowthStage>(
      input.stage,
      ["seedling", "vegetative", "flowering", "maturity"],
      "vegetative",
    ),
    ec:
      input.ec == null || !Number.isFinite(Number(input.ec))
        ? null
        : clamp(Number(input.ec), 0, 20),
    calibration: dry - wet >= 50 ? { dry, wet } : { ...DEFAULT_CALIBRATION },
    createdAt: num(input.createdAt, now),
    updatedAt: now,
  };
}

export function normalizePlot(input: unknown): Plot {
  const body = (input ?? {}) as Partial<Plot>;
  return makePlot(body);
}
