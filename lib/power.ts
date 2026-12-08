import { MONTHS, daysInMonth } from "./crops";
import type { ClimateNormals, Forecast, ForecastDay } from "./types";
import seedFile from "./climate-seeds.json";

const POWER_API = "https://power.larc.nasa.gov/api/temporal/climatology/point";
const POWER_PARAMS =
  "T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,ALLSKY_SFC_SW_DWN,RH2M";
const POWER_TTL = 24 * 60 * 60 * 1000;

const FORECAST_API = "https://api.open-meteo.com/v1/forecast";
const FORECAST_TTL = 30 * 60 * 1000;

interface SeedPoint {
  name: string;
  lat: number;
  lon: number;
  response: unknown;
}

interface SeedFile {
  generatedAt: string;
  points: Record<string, SeedPoint>;
}

const SEEDS = seedFile as unknown as SeedFile;

const climateCache = new Map<string, { at: number; data: ClimateNormals }>();
const forecastCache = new Map<string, { at: number; data: Forecast }>();

const keyFor = (lat: number, lon: number) => `${lat.toFixed(2)},${lon.toFixed(2)}`;

function haversineKm(
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number,
): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function nearestSeed(lat: number, lon: number): SeedPoint | null {
  let best: SeedPoint | null = null;
  let bestDistance = Infinity;
  for (const point of Object.values(SEEDS.points)) {
    const d = haversineKm(lat, lon, point.lat, point.lon);
    if (d < bestDistance) {
      bestDistance = d;
      best = point;
    }
  }
  return bestDistance <= 220 ? best : null;
}

function parsePower(json: unknown, fallback: boolean): ClimateNormals {
  const root = json as {
    properties?: { parameter?: Record<string, Record<string, number>> };
    header?: { sources?: string[]; range?: string };
  };
  const p = root?.properties?.parameter ?? {};

  const series = (name: string): number[] =>
    MONTHS.map((m) => {
      const v = p[name]?.[m];
      return typeof v === "number" && v > -900 ? v : 0;
    });

  const precip = series("PRECTOTCORR");
  const annualFromMonths = precip.reduce(
    (sum, mmPerDay, i) => sum + mmPerDay * daysInMonth(i + 1),
    0,
  );
  const annualAnn = p.PRECTOTCORR?.ANN;

  return {
    months: [...MONTHS],
    t2m: series("T2M"),
    t2mMax: series("T2M_MAX"),
    t2mMin: series("T2M_MIN"),
    precip,
    radiation: series("ALLSKY_SFC_SW_DWN"),
    rh: series("RH2M"),
    annualRainMm:
      typeof annualAnn === "number" && annualAnn > -900
        ? annualAnn * 365
        : annualFromMonths,
    source: `NASA POWER · ${root?.header?.sources?.join(" / ") ?? "MERRA-2"}`,
    period:
      root?.header?.range ??
      "25-year meteorological climatology (2001–2025)",
    cached: fallback,
    fallback,
    fetchedAt: Date.now(),
  };
}

export async function fetchClimate(
  lat: number,
  lon: number,
): Promise<ClimateNormals> {
  const key = keyFor(lat, lon);
  const hit = climateCache.get(key);
  if (hit && Date.now() - hit.at < POWER_TTL) {
    return { ...hit.data, cached: true };
  }

  try {
    const url = `${POWER_API}?parameters=${POWER_PARAMS}&community=AG&longitude=${lon}&latitude=${lat}&format=JSON`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(9000),
      headers: { "User-Agent": "Saqi/0.1 (hackathon demo)" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`POWER responded ${res.status}`);
    const data = parsePower(await res.json(), false);
    climateCache.set(key, { at: Date.now(), data });
    return data;
  } catch (error) {
    const seed = nearestSeed(lat, lon);
    if (!seed) throw error;
    const data = parsePower(seed.response, true);
    data.source = `NASA POWER seed · ${seed.name}`;
    climateCache.set(key, { at: Date.now(), data });
    return data;
  }
}

export async function fetchForecast(
  lat: number,
  lon: number,
): Promise<Forecast> {
  const key = keyFor(lat, lon);
  const hit = forecastCache.get(key);
  if (hit && Date.now() - hit.at < FORECAST_TTL) {
    return hit.data;
  }

  try {
    const url =
      `${FORECAST_API}?latitude=${lat}&longitude=${lon}` +
      "&daily=precipitation_sum,et0_fao_evapotranspiration,temperature_2m_max,temperature_2m_min" +
      "&timezone=auto&forecast_days=7";
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Open-Meteo responded ${res.status}`);
    const json = (await res.json()) as {
      daily?: {
        time?: string[];
        precipitation_sum?: number[];
        et0_fao_evapotranspiration?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
      };
    };
    const daily = json.daily ?? {};
    const days: ForecastDay[] = (daily.time ?? []).map((date, i) => ({
      date,
      rainMm: daily.precipitation_sum?.[i] ?? 0,
      et0Mm: daily.et0_fao_evapotranspiration?.[i] ?? 0,
      tMax: daily.temperature_2m_max?.[i] ?? 0,
      tMin: daily.temperature_2m_min?.[i] ?? 0,
    }));

    const data: Forecast = {
      days,
      rainNext48h: (days[0]?.rainMm ?? 0) + (days[1]?.rainMm ?? 0),
      et0Today: days[0]?.et0Mm ?? 4,
      available: days.length > 0,
      source: "Open-Meteo · ECMWF IFS",
      fetchedAt: Date.now(),
    };
    forecastCache.set(key, { at: Date.now(), data });
    return data;
  } catch {
    return {
      days: [],
      rainNext48h: 0,
      et0Today: 4,
      available: false,
      source: "unavailable",
      fetchedAt: Date.now(),
    };
  }
}
