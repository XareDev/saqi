"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Trash2, Droplet, Leaf, Sun as SunIcon } from "lucide-react";
import { useTheme } from "@/components/providers";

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
};

type ResearchPlot = {
  id: string;
  name: string;
  plant: PlantRecord | null;
  notes: string;
};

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
  },
];

const TREFLE_TOKEN = process.env.NEXT_PUBLIC_TREFLE_TOKEN ?? "";

export default function ResearchPage() {
  const { theme } = useTheme();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlantRecord[]>(PLANT_SEEDS);
  const [loading, setLoading] = useState(false);
  const [plots, setPlots] = useState<ResearchPlot[]>([
    { id: "plot-1", name: "Tomato Zone — Biskra", plant: PLANT_SEEDS[0], notes: "Primary summer crop" },
    { id: "plot-2", name: "Date Palm Zone — El Oued", plant: PLANT_SEEDS[1], notes: "Saharan oasis staple" },
  ]);
  const [searchResults, setSearchResults] = useState<PlantRecord[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    try {
      // Try TREFLE first (needs token)
      if (TREFLE_TOKEN) {
        const trefleRes = await fetch(
          `https://trefle.io/api/v1/plants/search?token=${TREFLE_TOKEN}&q=${encodeURIComponent(query)}&per_page=10`,
        );
        if (trefleRes.ok) {
          const trefleData = await trefleRes.json();
          const mapped: PlantRecord[] = (trefleData.data || []).map((p: any) => ({
            id: `trefle-${p.id}`,
            scientific_name: p.scientific_name || p.common_name || "",
            common_name: p.common_name,
            family: p.family,
            genus: p.genus,
            image_url: p.image_url ?? null,
            edible: p.edible_part ? true : null,
            duration: p.duration ?? null,
            synonyms_count: null,
          }));
          if (mapped.length > 0) {
            setSearchResults(mapped);
            return;
          }
        }
      }
      // Try OpenPlantDB next (no auth)
      const res = await fetch(`https://plants.fairbrook.org/api/plants?q=${encodeURIComponent(query)}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        const mapped: PlantRecord[] = data.data?.map((p: any) => ({
          id: p.slug || p.id,
          scientific_name: p.scientific_name || p.name,
          common_name: p.common_name || p.name,
          family: p.family,
          genus: p.genus,
          image_url: p.image_url,
          edible: p.edible ?? true,
          duration: p.duration,
          synonyms_count: p.synonyms_count,
        })) || [];
        if (mapped.length > 0) {
          setSearchResults(mapped);
          return;
        }
      }
      throw new Error("All plant APIs failed");
    } catch {
      // Fallback to local seeds
      setSearchResults(PLANT_SEEDS.filter((p) =>
        p.scientific_name.toLowerCase().includes(query.toLowerCase()) ||
        p.common_name?.toLowerCase().includes(query.toLowerCase())
      ));
    } finally {
      setSearchLoading(false);
    }
  };

  const addPlot = (plant: PlantRecord) => {
    const exists = plots.some((p) => p.plant?.id === plant.id);
    if (exists) return;
    const plot: ResearchPlot = {
      id: `plot-${Date.now()}`,
      name: `${plant.common_name || plant.scientific_name} Zone`,
      plant,
      notes: "",
    };
    setPlots((prev) => [...prev, plot]);
    setSearchResults([]);
    setQuery("");
  };

  const removePlot = (id: string) => {
    setPlots((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Crop Research</h1>
            <p className="text-muted-foreground">
              Look up any plant in OpenPlantDB, then add it as a managed zone.
            </p>
          </div>
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3 w-full md:w-96">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search a plant (tomato, date palm, wheat…)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="clay-input pl-10 pr-4 py-3 w-full"
              />
            </div>
            <button type="submit" disabled={searchLoading} className="clay-btn primary px-6 py-3 flex items-center gap-2">
              {searchLoading ? <span className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full" /> : <Search className="w-4 h-4" />}
              Search
            </button>
          </form>
        </div>

        {/* Search results */}
        {searchResults.length > 0 && (
          <div className="clay-card p-5 border border-border mb-8">
            <div className="flex items-center gap-2 mb-3">
              <Leaf className="w-4 h-4 text-primary" />
              <h3 className="font-semibold">Search results</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {searchResults.map((p) => (
                <div key={p.id} className="clay-card p-3 border border-border flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg clay bg-secondary/50 flex items-center justify-center">
                    <Leaf className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{p.common_name || p.scientific_name}</div>
                    <div className="text-xs text-muted-foreground truncate">{p.scientific_name}</div>
                    {p.family && (
                      <div className="text-xs text-muted-foreground">{p.family}</div>
                    )}
                  </div>
                  <button
                    onClick={() => addPlot(p)}
                    className="clay-btn px-3 py-2 text-xs text-primary hover:bg-primary/10"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Managed plots */}
        <div className="clay-card p-6 border border-border">
          <div className="flex items-center gap-2 mb-6">
            <Droplet className="w-5 h-5 text-primary" />
            <h2 className="font-bold text-lg">Managed zones</h2>
          </div>
          {plots.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-muted-foreground">No plants added yet. Search and add your first crop.</p>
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

function ZoneCard({ plot, onRemove }: { plot: ResearchPlot; onRemove: (id: string) => void }) {
  const p = plot.plant;
  return (
    <article className="clay-card p-4 border border-border group hover:shadow-lg transition-shadow">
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
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
      <div className="mb-3">
        <div className="font-medium">{p?.common_name || p?.scientific_name}</div>
        <div className="text-xs text-muted-foreground">{p?.scientific_name}</div>
        {p?.family && <div className="text-[10px] text-muted-foreground">{p.family}</div>}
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
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-border/50">
        <span className="text-xs text-muted-foreground">Edible: {p?.edible ? "Yes" : "No"}</span>
      </div>
    </article>
  );
}
