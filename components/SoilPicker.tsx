"use client";

import { Layers, Droplets, Waves, Gauge, MapPin, Mountain } from "lucide-react";
import { SOIL_AWC } from "@/lib/irrigation";
import type { SoilType } from "@/lib/types";
import Typeahead from "./Typeahead";

interface SoilInfo {
  id: SoilType;
  label: string;
  drainage: string;
  rhythm: string;
  note: string;
  where: string;
}

const SOILS: SoilInfo[] = [
  {
    id: "sandy",
    label: "Sandy",
    drainage: "Very fast",
    rhythm: "Frequent, short cycles",
    note: "Holds little water, so the root zone dries out within a day or two of irrigation.",
    where: "Saharan dunes and ergs (Souf, Adrar)",
  },
  {
    id: "loam",
    label: "Loam",
    drainage: "Moderate",
    rhythm: "Every few days",
    note: "Balanced retention and drainage; forgiving for most vegetables and orchards.",
    where: "River terraces, Mitidja plain",
  },
  {
    id: "clay",
    label: "Clay",
    drainage: "Slow",
    rhythm: "Infrequent, deep cycles",
    note: "High retention but slow infiltration; watch for waterlogging and runoff.",
    where: "Tell valleys, high plains depressions",
  },
  {
    id: "calcareous",
    label: "Calcareous",
    drainage: "Fast",
    rhythm: "Frequent, light cycles",
    note: "Alkaline, lime-rich soil; can lock up iron and phosphorus and often carries salts.",
    where: "Saharan oases, steppe margins (Ziban, M'zab)",
  },
];

/** Same clamp as lib/irrigation.ts rootZoneMm, so the card matches the engine. */
const rootZone = (soil: SoilType, depthM: number) =>
  Math.round(Math.min(240, Math.max(30, SOIL_AWC[soil] * depthM)));

export interface SoilPickerProps {
  value: SoilType;
  onChange: (id: SoilType) => void;
  /** If a crop is chosen, show how much water this soil stores in its root zone. */
  rootDepthM?: number;
}

function matchesSoil(s: SoilInfo, q: string): boolean {
  return (
    s.label.toLowerCase().includes(q) ||
    s.note.toLowerCase().includes(q) ||
    s.where.toLowerCase().includes(q) ||
    s.drainage.toLowerCase().includes(q)
  );
}

function SoilOption({ soil }: { soil: SoilInfo }) {
  return (
    <>
      <span className="tp-emoji tp-icon-tile" aria-hidden="true">
        <Mountain size={20} />
      </span>
      <span className="tp-body">
        <span className="tp-title">{soil.label}</span>
        <span className="tp-sub">{soil.where}</span>
        <span className="tp-chips">
          <span className="tp-chip" title="Available water capacity">
            <Droplets size={12} />
            {SOIL_AWC[soil.id]} mm/m
          </span>
          <span className="tp-chip" title="Drainage speed">
            <Waves size={12} />
            {soil.drainage}
          </span>
          <span className="tp-chip" title="Typical irrigation rhythm">
            <Gauge size={12} />
            {soil.rhythm}
          </span>
        </span>
      </span>
    </>
  );
}

export default function SoilPicker({ value, onChange, rootDepthM }: SoilPickerProps) {
  const selected = SOILS.find((s) => s.id === value) ?? SOILS[0];

  return (
    <section className="picker" aria-label="Soil">
      <div className="picker-head">
        <span className="picker-eyebrow">Soil</span>
        <h3 className="picker-title">What is your soil made of?</h3>
      </div>

      <Typeahead<SoilInfo>
        items={SOILS}
        getId={(s) => s.id}
        matches={matchesSoil}
        selectedId={selected.id}
        onSelect={(s) => onChange(s.id)}
        renderOption={(s) => <SoilOption soil={s} />}
        placeholder="Search soils — sandy, loam, clay, calcareous…"
        label="Search soil types"
        emptyText="No soil type matches that search."
        icon={<Layers size={18} />}
      />

      <div className="picker-summary" aria-live="polite">
        <div className="picker-summary-head">
          <span className="tp-emoji tp-icon-tile lg" aria-hidden="true">
            <Mountain size={26} />
          </span>
          <div>
            <div className="picker-summary-name">{selected.label}</div>
            <div className="tp-sub">{selected.where}</div>
          </div>
        </div>

        <div className="icon-grid">
          <div className="data-card">
            <span className="label">
              <Droplets size={12} /> Available water
            </span>
            <span className="value">{SOIL_AWC[selected.id]} mm/m</span>
            <span className="note">plant-available, per metre of soil</span>
          </div>
          <div className="data-card">
            <span className="label">
              <Waves size={12} /> Drainage
            </span>
            <span className="value">{selected.drainage}</span>
            <span className="note">how fast water leaves the root zone</span>
          </div>
          <div className="data-card">
            <span className="label">
              <Gauge size={12} /> Rhythm
            </span>
            <span className="value">{selected.rhythm}</span>
            <span className="note">typical drip schedule</span>
          </div>
          {rootDepthM ? (
            <div className="data-card">
              <span className="label">
                <MapPin size={12} /> Root-zone store
              </span>
              <span className="value">{rootZone(selected.id, rootDepthM)} mm</span>
              <span className="note">for the chosen crop ({rootDepthM} m roots)</span>
            </div>
          ) : null}
        </div>

        <p className="picker-note">
          {selected.note} Saqi uses this to turn raw probe readings into plant-available water %.
        </p>
      </div>
    </section>
  );
}
