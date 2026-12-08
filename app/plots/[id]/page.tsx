"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Play, RefreshCw, MapPin, Droplet, Sun, Gauge, Trash2, Edit2, ChevronRight } from "lucide-react";
import { useTheme } from "@/components/providers";
import dynamicImport from "next/dynamic";

// Leaflet/react-leaflet touch `window` at module load, so the map component
// must never be evaluated on the server. Load it client-only; the component
// itself still gates <MapContainer> behind its own `mounted` flag.
const MapRectangleSelector = dynamicImport(
  () => import("@/components/map-rectangle-selector"),
  {
    ssr: false,
    loading: () => (
      <div className="relative h-[500px] w-full rounded-clay-lg overflow-hidden border border-border shadow-lg bg-secondary/20">
        <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
          Loading map…
        </div>
      </div>
    ),
  }
);

export const dynamic = "force-dynamic";
export const dynamicParams = true;

type CropRecord = {
  id: string;
  name: string;
  nameAr: string;
  nameFr: string;
  emoji: string;
  varieties: string;
  waterNeedMm: [number, number];
  radiation: string;
  salinityECe: number;
  rootDepthM: number;
  trigger: { vegetative: number };
  tip: string;
};

const CROPS: CropRecord[] = [
  {
    id: "tomato",
    name: "Tomato",
    nameAr: "طماطم",
    nameFr: "Tomate",
    emoji: "🍅",
    varieties: "Roma, Cherry, Beefsteak",
    waterNeedMm: [400, 600],
    radiation: "High",
    salinityECe: 2.5,
    rootDepthM: 0.6,
    trigger: { vegetative: 0.38 },
    tip: "Consistent moisture prevents blossom-end rot; avoid waterlogging.",
  },
  {
    id: "date-palm",
    name: "Date Palm",
    nameAr: "نخيل",
    nameFr: "Palmier dattier",
    emoji: "🌴",
    varieties: "Deglet Nour, Ghars",
    waterNeedMm: [1500, 2500],
    radiation: "Very high",
    salinityECe: 4.0,
    rootDepthM: 2.0,
    trigger: { vegetative: 0.30 },
    tip: "Deep-rooted and drought-tolerant once established.",
  },
  {
    id: "durum-wheat",
    name: "Durum Wheat",
    nameAr: "قمح صلب",
    nameFr: "Blé dur",
    emoji: "🌾",
    varieties: "Om Rabia, Mexa",
    waterNeedMm: [350, 550],
    radiation: "High",
    salinityECe: 2.0,
    rootDepthM: 1.2,
    trigger: { vegetative: 0.45 },
    tip: "Critical water need at tillering and heading stages.",
  },
  {
    id: "potato",
    name: "Potato",
    nameAr: "بطاطس",
    nameFr: "Pomme de terre",
    emoji: "🥔",
    varieties: "Spunta, Nicola",
    waterNeedMm: [400, 700],
    radiation: "Medium-high",
    salinityECe: 1.7,
    rootDepthM: 0.5,
    trigger: { vegetative: 0.40 },
    tip: "Even moisture prevents hollow heart and knobs.",
  },
  {
    id: "onion",
    name: "Onion",
    nameAr: "بصل",
    nameFr: "Oignon",
    emoji: "🧅",
    varieties: "Red Creole, Texas Grano",
    waterNeedMm: [350, 550],
    radiation: "High",
    salinityECe: 1.2,
    rootDepthM: 0.4,
    trigger: { vegetative: 0.42 },
    tip: "Shallow roots — frequent light irrigation works best.",
  },
  {
    id: "olive",
    name: "Olive",
    nameAr: "زيتون",
    nameFr: "Olivier",
    emoji: "🫒",
    varieties: "Picholine, Arbequina",
    waterNeedMm: [600, 1000],
    radiation: "Very high",
    salinityECe: 6.0,
    rootDepthM: 1.5,
    trigger: { vegetative: 0.35 },
    tip: "Drought-tolerant; avoid excess water during flowering.",
  },
  {
    id: "watermelon",
    name: "Watermelon",
    nameAr: "بطيخ",
    nameFr: "Pastèque",
    emoji: "🍉",
    varieties: "Sugar Baby, Charleston Gray",
    waterNeedMm: [400, 600],
    radiation: "Very high",
    salinityECe: 1.2,
    rootDepthM: 0.8,
    trigger: { vegetative: 0.36 },
    tip: "Reduce water near maturity to concentrate sugars.",
  },
  {
    id: "pepper",
    name: "Pepper",
    nameAr: "فلفل",
    nameFr: "Piment",
    emoji: "🌶️",
    varieties: "Bell, Chili",
    waterNeedMm: [500, 800],
    radiation: "High",
    salinityECe: 1.5,
    rootDepthM: 0.5,
    trigger: { vegetative: 0.39 },
    tip: "Consistent moisture; blossom drop if too dry or hot.",
  },
  {
    id: "barley",
    name: "Barley",
    nameAr: "شعير",
    nameFr: "Orge",
    emoji: "🌾",
    varieties: "Local landraces",
    waterNeedMm: [300, 450],
    radiation: "High",
    salinityECe: 3.0,
    rootDepthM: 1.5,
    trigger: { vegetative: 0.48 },
    tip: "Most drought-tolerant cereal; suited to semi-arid zones.",
  },
  {
    id: "citrus",
    name: "Citrus",
    nameAr: "حمضيات",
    nameFr: "Agrumes",
    emoji: "🍊",
    varieties: "Navel orange, Clementine",
    waterNeedMm: [800, 1200],
    radiation: "High",
    salinityECe: 2.2,
    rootDepthM: 1.0,
    trigger: { vegetative: 0.37 },
    tip: "Steady moisture; avoid water stress at fruit set.",
  },
];

const DEMO_PLOTS: Record<string, any> = {
  "zone-1": {
    id: "zone-1",
    name: "Tomato Zone — Biskra",
    lat: 34.85,
    lon: 5.73,
    cropId: "tomato",
    soil: "loam",
    waterSource: "irrigated",
    stage: "vegetative",
    ec: 2.1,
    calibration: { dry: 3200, wet: 1200 },
    verdict: { score: 65, label: "Viable with management", window: "Spring–summer (coastal)", factors: [{ key: "temperature", score: 24, max: 30, label: "Temperature" }, { key: "water", score: 20, max: 30, label: "Water" }, { key: "solar", score: 12, max: 15, label: "Solar" }, { key: "salinity", score: 9, max: 25, label: "Salinity" }], climate: { annualRainMm: 180, seasonRainMm: 90, extremeMin: 5, extremeMax: 42 } },
    decision: { action: "irrigate", irrigate: true, moisturePct: 30.4, triggerPct: 38, rainNext48h: 0, et0: 4, deficitMm: 18, durationMin: 164, reason: "Root zone at 30.4% is below the 38% trigger. Refill ~22 mm ≈ 164 min of drip irrigation.", nextCheckHours: 12 },
    forecast: { rainNext48h: 0, et0Today: 4, days: [] },
    readings: [{ raw: 2800, moisturePct: 30.4, ts: Date.now() }],
  },
  "zone-2": {
    id: "zone-2",
    name: "Date Palm Zone — El Oued",
    lat: 33.37,
    lon: 6.86,
    cropId: "date-palm",
    soil: "sandy",
    waterSource: "irrigated",
    stage: "vegetative",
    ec: 3.5,
    calibration: { dry: 3300, wet: 1100 },
    verdict: { score: 82, label: "Highly viable", window: "Year-round", factors: [{ key: "temperature", score: 28, max: 30, label: "Temperature" }, { key: "water", score: 22, max: 30, label: "Water" }, { key: "solar", score: 14, max: 15, label: "Solar" }, { key: "salinity", score: 18, max: 25, label: "Salinity" }], climate: { annualRainMm: 60, seasonRainMm: 10, extremeMin: 8, extremeMax: 48 } },
    decision: { action: "irrigate", irrigate: true, moisturePct: 28.1, triggerPct: 30, rainNext48h: 0, et0: 6, deficitMm: 24, durationMin: 240, reason: "Root zone at 28.1% is below the 30% trigger. Refill ~28 mm ≈ 240 min.", nextCheckHours: 8 },
    forecast: { rainNext48h: 0, et0Today: 6, days: [] },
    readings: [{ raw: 3000, moisturePct: 28.1, ts: Date.now() }],
  },
  "zone-3": {
    id: "zone-3",
    name: "Durum Wheat Zone — Adrar",
    lat: 27.87,
    lon: -0.29,
    cropId: "durum-wheat",
    soil: "sandy",
    waterSource: "rainfed",
    stage: "vegetative",
    ec: 1.8,
    calibration: { dry: 3100, wet: 1000 },
    verdict: { score: 71, label: "Viable with management", window: "Winter–spring", factors: [{ key: "temperature", score: 26, max: 30, label: "Temperature" }, { key: "water", score: 18, max: 30, label: "Water" }, { key: "solar", score: 13, max: 15, label: "Solar" }, { key: "salinity", score: 14, max: 25, label: "Salinity" }], climate: { annualRainMm: 40, seasonRainMm: 25, extremeMin: 10, extremeMax: 46 } },
    decision: { action: "delay", irrigate: false, moisturePct: 45.2, triggerPct: 45, rainNext48h: 0, et0: 5, deficitMm: 0, durationMin: 0, reason: "Root zone at 45.2% is at the 45% trigger. Hold — monitor closely.", nextCheckHours: 24 },
    forecast: { rainNext48h: 0, et0Today: 5, days: [] },
    readings: [{ raw: 2200, moisturePct: 45.2, ts: Date.now() }],
  },
};

export default function ZoneDetailPage() {
  const params = useParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [plot, setPlot] = useState<any>(null);
  const [selectedRects, setSelectedRects] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const crop = CROPS.find((c) => c.id === (plot?.cropId ?? "tomato")) ?? CROPS[0];

  // Resolve the zone id client-side only. useParams() may be null/undefined
  // during SSR, so fall back to window.location.pathname (/plots/<id>).
  const rawId = params?.id;
  const paramId = Array.isArray(rawId) ? rawId[0] : rawId;

  useEffect(() => {
    let id = paramId;
    if (!id && typeof window !== "undefined") {
      const parts = window.location.pathname.split("/").filter(Boolean);
      id = parts[0] === "plots" ? parts[1] : undefined;
    }
    setZoneId(id ? decodeURIComponent(id) : "zone-1");
    setMounted(true);
  }, [paramId]);

  useEffect(() => {
    if (!mounted || !zoneId) return;
    const p = DEMO_PLOTS[zoneId] ?? DEMO_PLOTS["zone-1"];
    setPlot(p);
    const initial = [{
      id: "rect-1",
      bounds: [[p.lat - 0.006, p.lon - 0.006], [p.lat + 0.006, p.lon + 0.006]],
      label: p.name,
      color: "#22c55e",
    }];
    setSelectedRects(initial);
  }, [mounted, zoneId]);

  const runAnalysis = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 800));
    setBusy(false);
  };

  // Server render + first client render: plot is not resolved yet. Render a
  // skeleton so nothing dereferences `plot` before it exists.
  if (!mounted || !plot) {
    return (
      <div className="min-h-screen px-6 py-8" aria-busy="true">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <Link href="/plots" className="text-sm text-muted-foreground hover:text-primary mb-2 inline-flex items-center gap-1">
              <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: "50%", background: "var(--primary)", opacity: 0.8 }} /> Zones
            </Link>
            <div className="h-9 w-72 max-w-full rounded-lg bg-secondary/30 animate-pulse mb-2" />
            <div className="h-5 w-48 rounded-lg bg-secondary/20 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <div className="h-[500px] w-full rounded-clay-lg border border-border bg-secondary/20 animate-pulse" />
            </div>
            <div className="lg:col-span-7 space-y-6">
              <div className="clay-card p-5 border border-border h-64 animate-pulse" />
              <div className="clay-card p-5 border border-border h-40 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-end justify-between gap-4 mb-8">
          <div>
            <Link href="/plots" className="text-sm text-muted-foreground hover:text-primary mb-2 inline-flex items-center gap-1">
              <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: "50%", background: "var(--primary)", opacity: 0.8 }} /> Zones
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">{plot?.name}</h1>
            <p className="text-muted-foreground">
              {plot?.lat.toFixed(4)}, {plot?.lon.toFixed(4)} · {crop.emoji} {crop.name}
            </p>
          </div>
          <div className="flex gap-3">
            <button onClick={runAnalysis} disabled={busy} className="clay-btn primary px-6 py-3 flex items-center gap-2">
              {busy ? <span className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full" /> : <Play className="w-4 h-4" />}
              {busy ? "Scoring…" : "Run analysis"}
            </button>
            <button className="clay-btn px-6 py-3 flex items-center gap-2">
              <Edit2 className="w-4 h-4" /> Edit
            </button>
          </div>
        </div>

        {/* Map + Controls grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Map column */}
          <div className="lg:col-span-5">
            <MapRectangleSelector
              initialRects={selectedRects}
              onSelectionChange={(rects) => {
                setSelectedRects(rects);
                if (rects[0]) {
                  const center = [(rects[0].bounds[0][0] + rects[0].bounds[1][0]) / 2, (rects[0].bounds[0][1] + rects[0].bounds[1][1]) / 2];
                  setPlot((prev: any) => ({ ...prev, lat: center[0], lon: center[1] }));
                }
              }}
              className="map-section"
            />
          </div>

          {/* Controls column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Crop picker */}
            <div className="clay-card p-5 border border-border">
              <div className="flex items-center gap-3 mb-4">
                <CropIcon />
                <h3 className="font-bold">Crop</h3>
              </div>
              <div className="space-y-3">
                {CROPS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setPlot((prev: any) => ({ ...prev, cropId: c.id }))}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all border ${
                      plot?.cropId === c.id
                        ? "bg-primary/10 border-primary text-primary-foreground shadow-sm"
                        : "border-border hover:bg-secondary/50"
                    }`}
                  >
                    <span className="text-2xl">{c.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{c.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{c.nameAr} · {c.nameFr}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
                  </button>
                ))}
              </div>
            </div>

            {/* Soil + stage */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="clay-card p-4 border border-border">
                <h4 className="text-sm font-semibold mb-3">Soil</h4>
                <div className="flex items-center justify-between">
                  <span className="text-sm">{plot.soil.charAt(0).toUpperCase() + plot.soil.slice(1)}</span>
                  <span className="text-xs bg-secondary/50 px-2 py-1 rounded text-secondary-foreground">
                    AWC: {plot.soil === "sandy" ? "80 mm/m" : plot.soil === "loam" ? "160 mm/m" : "200 mm/m"}
                  </span>
                </div>
              </div>
              <div className="clay-card p-4 border border-border">
                <h4 className="text-sm font-semibold mb-3">Growth stage</h4>
                <div className="flex items-center justify-between">
                  <span className="text-sm">{plot.stage.charAt(0).toUpperCase() + plot.stage.slice(1)}</span>
                  <span className="text-xs bg-secondary/50 px-2 py-1 rounded text-secondary-foreground">{plot.stage}</span>
                </div>
              </div>
            </div>

            {/* Verdict */}
            <div className="clay-card p-6 border border-border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">Verdict</h3>
                <button className="clay-btn p-2 w-9 h-9 text-xs" onClick={runAnalysis} disabled={busy}>
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-baseline gap-2 mb-6">
                <span className="text-5xl font-bold text-primary">{plot?.verdict?.score ?? "—"}</span>
                <span className="text-lg text-muted-foreground">/100</span>
              </div>
              <div className="space-y-3">
                {plot?.verdict?.factors?.map((f: any) => (
                  <div key={f.key} className="flex items-center justify-between py-1">
                    <span className="text-sm text-muted-foreground">{f.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{Math.round(f.score)}/{f.max}</span>
                      <div className="h-1.5 w-20 bg-secondary/30 rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${(f.score / f.max) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
                <div className="pt-3 border-t border-border/50">
                  <span className="text-sm font-medium">Label:</span> <span className="text-primary font-semibold ml-1">{plot?.verdict?.label}</span>
                </div>
                <div className="pt-2">
                  <span className="text-xs text-muted-foreground block">{crop.tip}</span>
                </div>
              </div>
            </div>

            {/* Irrigation decision */}
            <div className="clay-card p-5 border border-border">
              <h4 className="font-bold mb-3 flex items-center gap-2">
                <Droplet className="w-4 h-4 text-primary" /> Irrigation call
              </h4>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium">Decision</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  plot?.decision?.irrigate
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "bg-secondary/10 text-secondary-foreground border border-secondary/30"
                }`}>
                  {plot?.decision?.action === "irrigate" ? "Irrigate now" : plot?.decision?.action === "delay" ? "Delay" : "Hold"}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground block">Moisture</span>
                  <span className="font-bold">{plot?.decision?.moisturePct ?? "—"}%</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Duration</span>
                  <span className="font-bold">{plot?.decision?.durationMin ?? "—"} min</span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block">Rain 48h</span>
                  <span className="font-bold">{plot?.decision?.rainNext48h ?? "—"} mm</span>
                </div>
              </div>
              <p className="text-sm mt-3 text-muted-foreground">{plot?.decision?.reason ?? "No live reading yet."}</p>
            </div>

            {/* Delete zone */}
            <button
              onClick={() => { router.push("/plots"); }}
              className="clay-btn w-full py-2.5 text-destructive flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> Delete zone
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CropIcon() {
  return <span className="text-xl">🌱</span>;
}
