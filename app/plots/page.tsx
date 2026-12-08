"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Trash2, Play, MapPin, Droplet, Sun, Gauge } from "lucide-react";
import { useTheme } from "@/components/providers";

type Zone = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  cropId: string | null;
  cropName: string | null;
  score: number | null;
  label: string | null;
  createdAt: string;
};

const DEMO_ZONES: Zone[] = [
  {
    id: "zone-1",
    name: "Tomato Zone — Biskra",
    lat: 34.85,
    lon: 5.73,
    cropId: "tomato",
    cropName: "Tomato",
    score: 65,
    label: "Viable with management",
    createdAt: "2026-12-01",
  },
  {
    id: "zone-2",
    name: "Date Palm Zone — El Oued",
    lat: 33.37,
    lon: 6.86,
    cropId: "date-palm",
    cropName: "Date Palm",
    score: 82,
    label: "Highly viable",
    createdAt: "2026-12-02",
  },
  {
    id: "zone-3",
    name: "Durum Wheat Zone — Adrar",
    lat: 27.87,
    lon: -0.29,
    cropId: "durum-wheat",
    cropName: "Durum Wheat",
    score: 71,
    label: "Viable with management",
    createdAt: "2026-12-03",
  },
];

export default function PlotsPage() {
  const { theme } = useTheme();
  const [zones, setZones] = useState<Zone[]>([]);
  const [newZoneName, setNewZoneName] = useState("");

  useEffect(() => {
    setZones(DEMO_ZONES);
  }, []);

  const addZone = () => {
    if (!newZoneName.trim()) return;
    const zone: Zone = {
      id: `zone-${Date.now()}`,
      name: newZoneName,
      lat: 34.85,
      lon: 5.73,
      cropId: null,
      cropName: null,
      score: null,
      label: null,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setZones((prev) => [zone, ...prev]);
    setNewZoneName("");
  };

  const deleteZone = (id: string) => {
    setZones((prev) => prev.filter((z) => z.id !== id));
  };

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Zones</h1>
            <p className="text-muted-foreground">
              Manage multiple field zones. Each zone has its own location,
              crop, and irrigation verdict.
            </p>
          </div>
          <div className="flex items-end gap-3">
            <input
              type="text"
              placeholder="New zone name (e.g. Tomato Zone)"
              value={newZoneName}
              onChange={(e) => setNewZoneName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addZone()}
              className="clay-input w-full md:w-72"
            />
            <button onClick={addZone} className="clay-btn primary px-6 py-3 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add zone
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {zones.map((zone) => (
            <ZoneCard key={zone.id} zone={zone} onDelete={deleteZone} theme={theme} />
          ))}
          {zones.length === 0 && (
            <div className="col-span-3 clay-card flex flex-col items-center justify-center py-20 text-center">
              <MapPin className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-bold mb-2">No zones yet</h3>
              <p className="text-muted-foreground mb-6">Create your first field zone to get started.</p>
              <button onClick={addZone} className="clay-btn primary px-8 py-3">
                <Plus className="w-4 h-4 mr-2" /> Add zone
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ZoneCard({
  zone,
  onDelete,
  theme,
}: {
  zone: Zone;
  onDelete: (id: string) => void;
  theme: "light" | "dark";
}) {
  const hasVerdict = zone.score != null;
  const scoreColor = zone.score != null
    ? zone.score >= 70
      ? "text-primary"
      : zone.score >= 50
        ? "text-warning"
        : "text-destructive"
    : "text-muted-foreground";

  return (
    <article
      className={`clay-card group hover:shadow-lg transition-shadow cursor-pointer border border-border`}
      onClick={() => {}}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-primary" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {zone.name.split(" — ")[0]}
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(zone.id);
          }}
          className="p-2 rounded-md text-muted-foreground hover:bg-secondary/50 hover:text-destructive transition-colors"
          aria-label="Delete zone"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="mb-4">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-xl font-bold">{zone.cropName ?? "No crop selected"}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          {zone.lat.toFixed(4)}, {zone.lon.toFixed(4)}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Verdict</span>
          <span className={`text-sm font-semibold ${scoreColor}`}>
            {hasVerdict ? `${zone.score}/100` : "—"}
          </span>
        </div>
        {hasVerdict && (
          <>
            <div className="h-2 w-full bg-secondary/30 rounded-full overflow-hidden">
              <div
                className={`h-full ${scoreColor} transition-all duration-700`}
                style={{ width: `${zone.score}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{zone.label}</span>
          </>
        )}
        {!hasVerdict && (
          <span className="text-xs text-muted-foreground">Run analysis to get a verdict</span>
        )}
      </div>

      <div className="mt-6 flex gap-2">
        <Link
          href={`/plots/${zone.id}`}
          className="clay-btn flex-1 py-2.5 text-sm text-center"
        >
          Open zone <Play className="w-3 h-3 ml-1" />
        </Link>
        {hasVerdict && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(zone.id);
            }}
            className="clay-btn p-2.5 w-10 text-center"
            aria-label="Delete zone"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </article>
  );
}
