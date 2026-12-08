"use client";

import { useState } from "react";
import {
  Search,
  Plus,
  Trash2,
  Droplet,
  Droplets,
  Leaf,
  Sun,
  Thermometer,
  Waves,
} from "lucide-react";

type PlantRecord = {
  id: string;
  scientific_name: string;
  common_name: string | null;
  family: string | null;
  genus: string | null;
  image_url: string | null;
  edible: boolean | null;
  duration: string | null;
  synonyms_count: number | null;
  water_need_mm?: [number, number];
  salinity_ece?: number;
  root_depth_m?: number;
};

type ResearchPlot = {
  id: string;
  name: string;
  plant: PlantRecord | null;
  notes: string;
};

/** Local seed fallback — matches the 10 crops in lib/crops.ts. */
const PLANT_SEEDS: PlantRecord[] = [
  {
    id: "tomato",
    scientific_name: "Solanum lycopersicum",
    common_name: "Tomato",
    family: "Solanaceae",
    genus: "Solanum",
    image_url: null,
    edible: true,
    duration: "Annual",
    synonyms_count: 12,
    water_need_mm: [450, 650],
    salinity_ece: 2.5,
    root_depth_m: 0.5,
  },
  {
    id: "date-palm",
    scientific_name: "Phoenix dactylifera",
    common_name: "Date palm",
    family: "Arecaceae",
    genus: "Phoenix",
    image_url: null,
    edible: true,
    duration: "Perennial",
    synonyms_count: 5,
    water_need_mm: [900, 1200],
    salinity_ece: 6.0,
    root_depth_m: 1.2,
  },
  {
    id: "durum-wheat",
    scientific_name: "Triticum durum",
    common_name: "Durum wheat",
    family: "Poaceae",
    genus: "Triticum",
    image_url: null,
    edible: true,
    duration: "Annual",
    synonyms_count: 8,
    water_need_mm: [420, 600],
    salinity_ece: 6.0,
    root_depth_m: 0.8,
  },
  {
    id: "potato",
    scientific_name: "Solanum tuberosum",
    common_name: "Potato",
    family: "Solanaceae",
    genus: "Solanum",
    image_url: null,
    edible: true,
    duration: "Annual",
    synonyms_count: 15,
    water_need_mm: [500, 700],
    salinity_ece: 1.7,
    root_depth_m: 0.4,
  },
  {
    id: "onion",
    scientific_name: "Allium cepa",
    common_name: "Onion",
    family: "Amaryllidaceae",
    genus: "Allium",
    image_url: null,
    edible: true,
    duration: "Annual",
    synonyms_count: 6,
    water_need_mm: [420, 600],
    salinity_ece: 1.2,
    root_depth_m: 0.3,
  },
  {
    id: "olive",
    scientific_name: "Olea europaea",
    common_name: "Olive",
    family: "Oleaceae",
    genus: "Olea",
    image_url: null,
    edible: true,
    duration: "Perennial",
    synonyms_count: 10,
    water_need_mm: [500, 800],
    salinity_ece: 4.0,
    root_depth_m: 1.2,
  },
  {
    id: "watermelon",
    scientific_name: "Citrullus lanatus",
    common_name: "Watermelon",
    family: "Cucurbitaceae",
    genus: "Citrullus",
    image_url: null,
    edible: true,
    duration: "Annual",
    synonyms_count: 7,
    water_need_mm: [400, 600],
    salinity_ece: 2.5,
    root_depth_m: 0.5,
  },
  {
    id: "pepper",
    scientific_name: "Capsicum annuum",
    common_name: "Pepper",
    family: "Solanaceae",
    genus: "Capsicum",
    image_url: null,
    edible: true,
    duration: "Annual",
    synonyms_count: 9,
    water_need_mm: [450, 650],
    salinity_ece: 1.5,
    root_depth_m: 0.4,
  },
  {
    id: "barley",
    scientific_name: "Hordeum vulgare",
    common_name: "Barley",
    family: "Poaceae",
    genus: "Hordeum",
    image_url: null,
    edible: true,
    duration: "Annual",
    synonyms_count: 11,
    water_need_mm: [320, 480],
    salinity_ece: 8.0,
    root_depth_m: 0.8,
  },
  {
    id: "citrus",
    scientific_name: "Citrus × sinensis",
    common_name: "Citrus",
    family: "Rutaceae",
    genus: "Citrus",
    image_url: null,
    edible: true,
    duration: "Perennial",
    synonyms_count: 14,
    water_need_mm: [800, 1100],
    salinity_ece: 1.7,
    root_depth_m: 0.9,
  },
];

export default function ResearchPage() {
  const [query, setQuery] = useState("");
  const [plots, setPlots] = useState<ResearchPlot[]>([
    { id: "plot-1", name: "Tomato Zone — Biskra", plant: PLANT_SEEDS[0], notes: "Primary summer crop" },
    { id: "plot-2", name: "Date Palm Zone — El Oued", plant: PLANT_SEEDS[1], notes: "Saharan oasis staple" },
  ]);
  const [searchResults, setSearchResults] = useState<PlantRecord[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [source, setSource] = useState<"seed" | "api">("seed");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchResults(null);
      return;
    }
    setSearchLoading(true);
    const q = query.toLowerCase();
    try {
      const res = await fetch(
        `https://plants.fairbrook.org/api/plants?q=${encodeURIComponent(query)}&limit=12`,
      );
      if (!res.ok) throw new Error("API failed");
      const data = await res.json();
      const mapped: PlantRecord[] =
        data.data?.map((p: any) => ({
          id: p.slug || String(p.id),
          scientific_name: p.scientific_name || p.name || "",
          common_name: p.common_name || p.name || null,
          family: p.family || null,
          genus: p.genus || null,
          image_url: p.image_url || null,
          edible: p.edible ?? true,
          duration: p.duration || null,
          synonyms_count: p.synonyms_count ?? null,
        })) || [];
      if (mapped.length > 0) {
        setSearchResults(mapped);
        setSource("api");
        return;
      }
      throw new Error("Empty");
    } catch {
      // Fallback: filter local seeds
      const filtered = PLANT_SEEDS.filter(
        (p) =>
          p.scientific_name.toLowerCase().includes(q) ||
          p.common_name?.toLowerCase().includes(q) ||
          p.family?.toLowerCase().includes(q) ||
          p.genus?.toLowerCase().includes(q),
      );
      setSearchResults(filtered);
      setSource("seed");
    } finally {
      setSearchLoading(false);
    }
  };

  const addPlot = (plant: PlantRecord) => {
    if (plots.some((p) => p.plant?.id === plant.id)) return;
    setPlots((prev) => [
      ...prev,
      {
        id: `plot-${Date.now()}`,
        name: `${plant.common_name || plant.scientific_name} Zone`,
        plant,
        notes: "",
      },
    ]);
    setSearchResults(null);
    setQuery("");
  };

  const removePlot = (id: string) => {
    setPlots((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="zpage">
      <div className="zpage-inner">
        <div className="zhead">
          <div>
            <h1>Crop Research</h1>
            <p>
              Look up botanical data from OpenPlantDB, then add a crop as a
              managed zone.
            </p>
          </div>
          <form onSubmit={handleSearch} className="flex gap-3 w-full md:w-96">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search — tomato, date palm, wheat…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="clay-input pl-10 pr-4 py-3 w-full"
              />
            </div>
            <button
              type="submit"
              disabled={searchLoading}
              className="clay-btn primary px-6 py-3 flex items-center gap-2"
            >
              {searchLoading ? (
                <span className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Search
            </button>
          </form>
        </div>

        {/* Search results */}
        {searchResults !== null && (
          <div className="clay-card p-5 border border-border mb-8">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-primary" />
                <h3 className="font-semibold">Search results</h3>
                <span className="text-xs text-muted-foreground">
                  {searchResults.length} found ·{" "}
                  {source === "api" ? "OpenPlantDB" : "local seeds"}
                </span>
              </div>
              <button
                onClick={() => setSearchResults(null)}
                className="text-xs text-muted-foreground hover:text-primary"
              >
                Clear
              </button>
            </div>
            {searchResults.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No plants match "{query}". Try a different name.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchResults.map((p) => (
                  <PlantCard key={p.id} plant={p} onAdd={() => addPlot(p)} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Managed plots */}
        <div className="clay-card p-6 border border-border">
          <div className="flex items-center gap-2 mb-6">
            <Droplet className="w-5 h-5 text-primary" />
            <h2 className="font-bold text-lg">Managed zones</h2>
            <span className="text-xs text-muted-foreground ml-2">
              {plots.length} crop{plots.length !== 1 ? "s" : ""}
            </span>
          </div>
          {plots.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Leaf className="w-10 h-10 text-muted-foreground mb-3" />
              <p className="text-muted-foreground">
                No plants added yet. Search and add your first crop.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {plots.map((plot) => (
                <ZoneCard key={plot.id} plot={plot} onRemove={removePlot} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PlantCard({
  plant,
  onAdd,
}: {
  plant: PlantRecord;
  onAdd: () => void;
}) {
  const alreadyAdded = false; // would need plots reference; keep simple
  return (
    <div className="clay-card p-4 border border-border flex flex-col gap-3">
      <div className="flex items-start gap-3">
        {plant.image_url ? (
          <img
            src={plant.image_url}
            alt={plant.common_name || plant.scientific_name}
            className="w-12 h-12 rounded-lg object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-secondary/50 flex items-center justify-center">
            <Leaf className="w-6 h-6 text-primary" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-semibold truncate">
            {plant.common_name || plant.scientific_name}
          </div>
          <div className="text-xs text-muted-foreground italic truncate">
            {plant.scientific_name}
          </div>
          {plant.family && (
            <div className="text-xs text-muted-foreground">
              {plant.family}
              {plant.genus ? ` · ${plant.genus}` : ""}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        {plant.water_need_mm && (
          <div className="p-2 rounded bg-secondary/50 border border-secondary/30 flex items-center gap-1.5">
            <Droplets size={12} className="text-primary shrink-0" />
            <span>
              {plant.water_need_mm[0]}–{plant.water_need_mm[1]} mm
            </span>
          </div>
        )}
        {plant.salinity_ece != null && (
          <div className="p-2 rounded bg-secondary/50 border border-secondary/30 flex items-center gap-1.5">
            <Waves size={12} className="text-primary shrink-0" />
            <span>{plant.salinity_ece} dS/m</span>
          </div>
        )}
        <div className="p-2 rounded bg-secondary/50 border border-secondary/30 flex items-center gap-1.5">
          <Sun size={12} className="text-primary shrink-0" />
          <span>{plant.duration ?? "—"}</span>
        </div>
        <div className="p-2 rounded bg-secondary/50 border border-secondary/30 flex items-center gap-1.5">
          <Thermometer size={12} className="text-primary shrink-0" />
          <span>{plant.edible ? "Edible" : "Ornamental"}</span>
        </div>
      </div>

      <button
        onClick={onAdd}
        disabled={alreadyAdded}
        className="clay-btn primary w-full py-2 text-sm mt-auto"
      >
        <Plus size={14} className="mr-1" /> Add as zone
      </button>
    </div>
  );
}

function ZoneCard({
  plot,
  onRemove,
}: {
  plot: ResearchPlot;
  onRemove: (id: string) => void;
}) {
  const p = plot.plant;
  return (
    <article className="clay-card p-4 border border-border group">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4 text-primary" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {plot.name.split(" — ")[0]}
          </span>
        </div>
        <button
          onClick={() => onRemove(plot.id)}
          className="p-1.5 rounded-md text-muted-foreground hover:bg-secondary/50 hover:text-destructive transition-colors"
          aria-label={`Remove ${plot.name}`}
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
      <div className="mb-3">
        <div className="font-medium">{p?.common_name || p?.scientific_name}</div>
        <div className="text-xs text-muted-foreground italic">
          {p?.scientific_name}
        </div>
        {p?.family && (
          <div className="text-[10px] text-muted-foreground">{p.family}</div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs mb-3">
        <div className="p-2 rounded bg-secondary/50 border border-secondary/30">
          <span className="text-muted-foreground block">Family</span>
          <span className="font-medium">{p?.family ?? "—"}</span>
        </div>
        <div className="p-2 rounded bg-secondary/50 border border-secondary/30">
          <span className="text-muted-foreground block">Type</span>
          <span className="font-medium">{p?.duration ?? "—"}</span>
        </div>
        {p?.water_need_mm && (
          <div className="p-2 rounded bg-secondary/50 border border-secondary/30">
            <span className="text-muted-foreground block">Water need</span>
            <span className="font-medium">
              {p.water_need_mm[0]}–{p.water_need_mm[1]} mm
            </span>
          </div>
        )}
        {p?.salinity_ece != null && (
          <div className="p-2 rounded bg-secondary/50 border border-secondary/30">
            <span className="text-muted-foreground block">Salinity</span>
            <span className="font-medium">{p.salinity_ece} dS/m</span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-border/50 text-xs text-muted-foreground">
        <span>Edible: {p?.edible ? "Yes" : "No"}</span>
        {p?.synonyms_count != null && <span>{p.synonyms_count} synonyms</span>}
      </div>
    </article>
  );
}
