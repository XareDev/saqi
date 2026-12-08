import { MONTH_LABELS, RADIATION_RANGE, daysInMonth } from "./crops";
import type {
  ClimateNormals,
  Crop,
  CropWindow,
  Factor,
  Plot,
  Verdict,
  VerdictClimate,
} from "./types";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function monthsOf(climate: ClimateNormals, window: CropWindow) {
  return window.months.map((m) => m - 1).filter((i) => i >= 0 && i < 12);
}

function temperatureFactor(
  crop: Crop,
  climate: ClimateNormals,
  window: CropWindow,
): Factor {
  const idx = monthsOf(climate, window);
  const [optMin, optMax] = crop.optimal;
  const [absMin, absMax] = crop.absolute;
  let penalty = 0;
  let total = 0;

  for (const i of idx) {
    const t = climate.t2m[i];
    total += t;
    if (t < optMin) penalty += (optMin - t) * (t < absMin ? 4 : 1.6);
    else if (t > optMax) penalty += (t - optMax) * (t > absMax ? 4 : 2);
  }

  const avgPenalty = idx.length ? penalty / idx.length : 0;
  const meanT = idx.length ? total / idx.length : 0;

  // 25-year monthly extremes are not means: a single frost or heat spike can
  // kill a crop, so it must move the score, not just the field notes.
  const extremeMin = idx.length ? Math.min(...idx.map((i) => climate.t2mMin[i])) : 0;
  const extremeMax = idx.length ? Math.max(...idx.map((i) => climate.t2mMax[i])) : 0;
  let extremePenalty = 0;
  if (extremeMin < crop.coldStress) {
    extremePenalty += Math.min(12, (crop.coldStress - extremeMin) * 1.4);
  }
  if (extremeMax > crop.heatStress) {
    extremePenalty += Math.min(10, (extremeMax - crop.heatStress) * 0.55);
  }

  const score = clamp(30 - avgPenalty * 3 - extremePenalty, 0, 30);

  return {
    key: "temperature",
    label: "Temperature fit",
    score,
    max: 30,
    detail: `Mean ${round1(meanT)} °C vs a ${optMin}–${optMax} °C band · recorded extremes ${round1(
      extremeMin,
    )} to ${round1(extremeMax)} °C.`,
  };
}

function waterFactor(
  crop: Crop,
  climate: ClimateNormals,
  window: CropWindow,
  plot: Plot,
): { factor: Factor; seasonRainMm: number; needMm: number; coverage: number } {
  const seasonRainMm = window.months.reduce(
    (sum, m) => sum + climate.precip[m - 1] * daysInMonth(m),
    0,
  );
  const needMm = (crop.waterNeedMm[0] + crop.waterNeedMm[1]) / 2;
  const coverage = needMm > 0 ? seasonRainMm / needMm : 0;

  const score =
    plot.waterSource === "irrigated"
      ? clamp(10 + 20 * Math.min(1, coverage * 3), 0, 30)
      : clamp(30 * Math.pow(Math.min(1, coverage), 0.7), 0, 30);

  const supply =
    plot.waterSource === "irrigated"
      ? "Irrigation is assumed available; rainfall reduces the pumping bill."
      : "Rainfed only — no supplemental water assumed.";

  return {
    factor: {
      key: "water",
      label: "Water balance",
      score,
      max: 30,
      detail: `Season rainfall ${Math.round(seasonRainMm)} mm covers ${Math.round(
        coverage * 100,
      )}% of the ~${Math.round(needMm)} mm demand. ${supply}`,
    },
    seasonRainMm,
    needMm,
    coverage,
  };
}

function solarFactor(
  crop: Crop,
  climate: ClimateNormals,
  window: CropWindow,
): { factor: Factor; seasonRad: number } {
  const idx = monthsOf(climate, window);
  const seasonRad = mean(idx.map((i) => climate.radiation[i]));
  const [lo, hi] = RADIATION_RANGE[crop.radiation];

  let score = 15;
  if (seasonRad < lo) score -= (lo - seasonRad) * 2.2;
  if (seasonRad > hi) score -= (seasonRad - hi) * 1.2;

  return {
    factor: {
      key: "solar",
      label: "Solar resource",
      score: clamp(score, 0, 15),
      max: 15,
      detail: `${round1(seasonRad)} MJ/m²/day vs a ${lo}–${hi} preference (${crop.radiation} light).`,
    },
    seasonRad,
  };
}

function salinityFactor(
  crop: Crop,
  climate: ClimateNormals,
  plot: Plot,
): { factor: Factor; aridity: number } {
  const aridity = clamp(1 - climate.annualRainMm / 350, 0, 1);
  const tolerance = crop.salinityECe;
  const tolFactor = clamp(tolerance / 8, 0, 1);

  let score = 25 * (0.35 + 0.65 * tolFactor) * (1 - 0.3 * aridity);

  if (plot.ec != null && Number.isFinite(plot.ec)) {
    const ratio = plot.ec / tolerance;
    const measured = clamp(25 * (1.15 - ratio * 0.55), 0, 25);
    score = Math.min(score, measured);
  }

  const measuredNote =
    plot.ec != null && Number.isFinite(plot.ec)
      ? ` Measured ECe ${round1(plot.ec)} dS/m.`
      : " No measured ECe — add a soil test to sharpen this.";

  return {
    factor: {
      key: "salinity",
      label: "Salinity & soil risk",
      score: clamp(score, 0, 25),
      max: 25,
      detail: `Annual rain ${Math.round(climate.annualRainMm)} mm (aridity ${Math.round(
        aridity * 100,
      )}%) · crop tolerance ${tolerance} dS/m.${measuredNote}`,
    },
    aridity,
  };
}

function buildActions(
  crop: Crop,
  plot: Plot,
  factors: Factor[],
  climate: ClimateNormals,
  window: CropWindow,
  coverage: number,
  needMm: number,
  extremeMax: number,
  extremeMin: number,
): string[] {
  const by = Object.fromEntries(factors.map((f) => [f.key, f])) as Record<
    Factor["key"],
    Factor
  >;
  const actions: string[] = [];

  if (by.water.score < by.water.max * 0.6) {
    if (plot.waterSource === "rainfed") {
      actions.push(
        `Rainfall covers only ${Math.round(coverage * 100)}% of demand — plan supplemental irrigation or a shorter-cycle variety.`,
      );
    } else {
      actions.push(
        `Irrigation must supply about ${Math.round(
          Math.max(0, needMm - needMm * coverage),
        )} mm this season — schedule night watering and budget pump energy.`,
      );
    }
  }

  if (by.salinity.score < by.salinity.max * 0.62) {
    actions.push(
      `Test soil ECe (crop threshold ${crop.salinityECe} dS/m) and leach salts before planting.`,
    );
  }

  if (by.temperature.score < by.temperature.max * 0.6) {
    actions.push(
      `Shift the planting window or use a tunnel/shade net — the window mean sits outside the comfort band.`,
    );
  }

  if (by.solar.score < by.solar.max * 0.6) {
    actions.push(
      `Radiation is below this crop's preference; choose a low-light variety or a sunnier window.`,
    );
  }

  if (extremeMax > crop.heatStress) {
    actions.push(
      `Recorded extreme of ${Math.round(extremeMax)} °C — plan shade net and heat-tolerant varieties.`,
    );
  }

  if (extremeMin < crop.coldStress) {
    actions.push(
      `Recorded low of ${Math.round(extremeMin)} °C — protect seedlings from frost.`,
    );
  }

  if (!actions.includes(crop.tip) && actions.length < 4) actions.push(crop.tip);

  return actions.slice(0, 4);
}

function labelFor(score: number): Verdict["label"] {
  if (score >= 78) return "Strong fit";
  if (score >= 62) return "Viable with management";
  if (score >= 45) return "Marginal";
  return "Poor fit";
}

const LABEL_PHRASE: Record<Verdict["label"], string> = {
  "Strong fit": "a strong fit",
  "Viable with management": "viable with management",
  Marginal: "marginal",
  "Poor fit": "a poor fit",
};

function scoreWindow(
  crop: Crop,
  climate: ClimateNormals,
  plot: Plot,
  window: CropWindow,
): Verdict {
  const temp = temperatureFactor(crop, climate, window);
  const water = waterFactor(crop, climate, window, plot);
  const solar = solarFactor(crop, climate, window);
  const salinity = salinityFactor(crop, climate, plot);

  const factors: Factor[] = [temp, water.factor, solar.factor, salinity.factor];
  const total = factors.reduce((sum, f) => sum + f.score, 0);
  const score = Math.round(clamp(total, 0, 100));
  const label = labelFor(score);

  const idx = monthsOf(climate, window);
  const extremeMax = idx.length
    ? Math.max(...idx.map((i) => climate.t2mMax[i]))
    : 0;
  const extremeMin = idx.length
    ? Math.min(...idx.map((i) => climate.t2mMin[i]))
    : 0;

  const climateSummary: VerdictClimate = {
    months: [...MONTH_LABELS],
    t2m: climate.t2m,
    t2mMax: climate.t2mMax,
    t2mMin: climate.t2mMin,
    precip: climate.precip,
    radiation: climate.radiation,
    rh: climate.rh,
    annualRainMm: climate.annualRainMm,
    seasonRainMm: Math.round(water.seasonRainMm),
    seasonRad: round1(solar.seasonRad),
    seasonMeanT: round1(mean(idx.map((i) => climate.t2m[i]))),
    windowLabel: window.label,
    windowMonths: [...window.months],
    extremeMax: round1(extremeMax),
    extremeMin: round1(extremeMin),
  };

  const actions = buildActions(
    crop,
    plot,
    factors,
    climate,
    window,
    water.coverage,
    water.needMm,
    extremeMax,
    extremeMin,
  );

  const place = plot.name || "this plot";
  const headline = `${crop.name} is ${LABEL_PHRASE[label]} in ${place} · ${window.label}.`;

  return {
    plotId: plot.id,
    cropId: crop.id,
    score,
    label,
    headline,
    factors,
    actions,
    window,
    climate: climateSummary,
    meta: {
      source: climate.source,
      period: climate.period,
      cached: climate.cached,
      fallback: climate.fallback,
      fetchedAt: climate.fetchedAt,
    },
  };
}

/**
 * Scores every candidate planting window and returns the best one.
 * The verdict is deliberately transparent: four weighted factors that sum to 100.
 */
export function scoreCrop(
  crop: Crop,
  climate: ClimateNormals,
  plot: Plot,
): Verdict {
  const candidates = crop.windows.map((w) => scoreWindow(crop, climate, plot, w));
  return candidates.reduce((best, cur) => (cur.score > best.score ? cur : best));
}
