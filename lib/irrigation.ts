import type {
  Calibration,
  Crop,
  Forecast,
  IrrigationDecision,
  Plot,
  SoilType,
} from "./types";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Plant-available water capacity, mm per metre of soil. */
export const SOIL_AWC: Record<SoilType, number> = {
  sandy: 80,
  loam: 160,
  clay: 200,
  calcareous: 110,
};

/** Assumed drip application rate, mm/hour. */
export const DRIP_RATE_MM_H = 8;
const TARGET_FILL = 0.85;

export function rootZoneMm(plot: Plot, crop: Crop): number {
  return clamp(SOIL_AWC[plot.soil] * crop.rootDepthM, 30, 240);
}

/**
 * Capacitive probes read HIGH in dry air and LOW in water.
 * Returns the fraction of plant-available water, 0–100.
 */
export function rawToMoisture(raw: number, cal: Calibration): number {
  const span = cal.dry - cal.wet;
  if (!Number.isFinite(span) || Math.abs(span) < 50) return 0;
  return clamp(((cal.dry - raw) / span) * 100, 0, 100);
}

export function moistureToRaw(moisturePct: number, cal: Calibration): number {
  const span = cal.dry - cal.wet;
  return Math.round(clamp(cal.dry - (moisturePct / 100) * span, 0, 4095));
}

export function decideIrrigation(args: {
  plot: Plot;
  crop: Crop;
  moisturePct: number;
  forecast: Forecast;
  now?: number;
}): IrrigationDecision {
  const { plot, crop, moisturePct, forecast } = args;
  const now = args.now ?? Date.now();
  const triggerPct = Math.round(crop.trigger[plot.stage] * 100);
  const rain = forecast.rainNext48h;
  const et0 = forecast.et0Today || 4;
  const rz = rootZoneMm(plot, crop);
  const base = {
    moisturePct: Math.round(moisturePct * 10) / 10,
    triggerPct,
    rainNext48h: Math.round(rain * 10) / 10,
    et0,
    ts: now,
  };

  if (moisturePct < triggerPct) {
    if (rain >= 6) {
      return {
        ...base,
        action: "delay",
        irrigate: false,
        durationMin: 0,
        deficitMm: 0,
        nextCheckHours: 24,
        reason: `${Math.round(rain)} mm of rain is forecast in the next 48 h — hold irrigation and recheck after the event.`,
      };
    }

    const deficitMm = ((TARGET_FILL * 100 - moisturePct) / 100) * rz;
    const rawMinutes = Math.round((deficitMm / DRIP_RATE_MM_H) * 60);
    const durationMin = clamp(rawMinutes, 10, 180);

    return {
      ...base,
      action: "irrigate",
      irrigate: true,
      durationMin,
      deficitMm: Math.round(deficitMm),
      nextCheckHours: 12,
      reason: `Root zone at ${base.moisturePct}% is below the ${triggerPct}% trigger. Refill ~${Math.round(
        deficitMm,
      )} mm ≈ ${durationMin} min of drip at ${DRIP_RATE_MM_H} mm/h${
        rawMinutes > 180 ? " — split into two cycles" : ""
      }.`,
    };
  }

  const headroomMm = ((moisturePct - triggerPct) / 100) * rz;
  const nextCheckHours = clamp(
    Math.round((headroomMm / Math.max(et0, 0.5)) * 24),
    6,
    48,
  );

  return {
    ...base,
    action: "hold",
    irrigate: false,
    durationMin: 0,
    deficitMm: 0,
    nextCheckHours,
    reason: `Root zone at ${base.moisturePct}% is above the ${triggerPct}% trigger. Next check in ~${nextCheckHours} h (ET₀ ${et0.toFixed(
      1,
    )} mm/day).`,
  };
}
