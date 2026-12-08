export type WaterSource = "irrigated" | "rainfed";
export type SoilType = "sandy" | "loam" | "clay" | "calcareous";
export type GrowthStage = "seedling" | "vegetative" | "flowering" | "maturity";
export type IrrigationAction = "irrigate" | "delay" | "hold";

export interface Calibration {
  /** Raw ADC value with the probe in dry air. */
  dry: number;
  /** Raw ADC value with the probe in saturated soil / water. */
  wet: number;
}

export interface Plot {
  id: string;
  name: string;
  lat: number;
  lon: number;
  cropId: string;
  waterSource: WaterSource;
  soil: SoilType;
  stage: GrowthStage;
  /** Optional measured soil salinity, dS/m (ECe). */
  ec: number | null;
  calibration: Calibration;
  createdAt: number;
  updatedAt: number;
}

export interface CropWindow {
  id: string;
  label: string;
  /** 1 = January … 12 = December */
  months: number[];
}

export interface Crop {
  id: string;
  name: string;
  nameFr: string;
  nameAr: string;
  emoji: string;
  /** Comfortable monthly mean temperature band, °C. */
  optimal: [number, number];
  /** Survival band; outside this, penalties are severe. */
  absolute: [number, number];
  heatStress: number;
  coldStress: number;
  windows: CropWindow[];
  /** Seasonal water demand, mm. */
  waterNeedMm: [number, number];
  /** ECe threshold for yield decline, dS/m. */
  salinityECe: number;
  radiation: "low" | "medium" | "high";
  rootDepthM: number;
  trigger: Record<GrowthStage, number>;
  varieties: string;
  tip: string;
}

export interface ClimateNormals {
  months: string[];
  t2m: number[];
  t2mMax: number[];
  t2mMin: number[];
  precip: number[];
  radiation: number[];
  rh: number[];
  annualRainMm: number;
  source: string;
  period: string;
  cached: boolean;
  fallback: boolean;
  fetchedAt: number;
}

export interface VerdictClimate {
  months: string[];
  t2m: number[];
  t2mMax: number[];
  t2mMin: number[];
  precip: number[];
  radiation: number[];
  rh: number[];
  annualRainMm: number;
  seasonRainMm: number;
  seasonRad: number;
  seasonMeanT: number;
  windowLabel: string;
  windowMonths: number[];
  extremeMax: number;
  extremeMin: number;
}

export interface Factor {
  key: "temperature" | "water" | "solar" | "salinity";
  label: string;
  score: number;
  max: number;
  detail: string;
}

export interface Verdict {
  plotId: string;
  cropId: string;
  score: number;
  label: "Strong fit" | "Viable with management" | "Marginal" | "Poor fit";
  headline: string;
  factors: Factor[];
  actions: string[];
  window: CropWindow;
  climate: VerdictClimate;
  meta: {
    source: string;
    period: string;
    cached: boolean;
    fallback: boolean;
    fetchedAt: number;
  };
}

export interface ForecastDay {
  date: string;
  rainMm: number;
  et0Mm: number;
  tMax: number;
  tMin: number;
}

export interface Forecast {
  days: ForecastDay[];
  rainNext48h: number;
  et0Today: number;
  available: boolean;
  source: string;
  fetchedAt: number;
}

export interface IrrigationDecision {
  action: IrrigationAction;
  irrigate: boolean;
  durationMin: number;
  reason: string;
  moisturePct: number;
  triggerPct: number;
  deficitMm: number;
  rainNext48h: number;
  et0: number;
  nextCheckHours: number;
  ts: number;
}

export interface Reading {
  id: string;
  plotId: string;
  raw: number;
  moisturePct: number;
  ts: number;
  decision: IrrigationDecision;
  /** Where the sample came from: a real probe POST or the demo replay. */
  source?: "probe" | "replay";
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type AlertLevel = "info" | "warn" | "danger";

export interface AlertItem {
  level: AlertLevel;
  title: string;
  detail: string;
}
