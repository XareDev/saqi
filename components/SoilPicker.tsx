"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { GaugeIcon, DropletIcon, LeafIcon } from "./ui";
import type { SoilType } from "@/lib/types";

const SOIL_TYPES: {
  id: SoilType;
  label: string;
  awc: string;
  note: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "sandy",
    label: "Sandy",
    awc: "80 mm/m",
    note: "Fast drainage, frequent light irrigation",
    icon: <DropletIcon className="icon" />,
  },
  {
    id: "loam",
    label: "Loam",
    awc: "160 mm/m",
    note: "Balanced water retention and drainage",
    icon: <LeafIcon className="icon" />,
  },
  {
    id: "clay",
    label: "Clay",
    awc: "200 mm/m",
    note: "High retention, risk of waterlogging",
    icon: <GaugeIcon className="icon" />,
  },
  {
    id: "calcareous",
    label: "Calcareous",
    awc: "110 mm/m",
    note: "Alkaline, common in Saharan oases",
    icon: <GaugeIcon className="icon" />,
  },
];

export interface SoilPickerProps {
  value: SoilType;
  onChange: (id: SoilType) => void;
}

export default function SoilPicker({ value, onChange }: SoilPickerProps) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return SOIL_TYPES.filter(
      (s) => s.label.toLowerCase().includes(q) || s.note.toLowerCase().includes(q)
    );
  }, [query]);

  const selected = SOIL_TYPES.find((s) => s.id === value) ?? SOIL_TYPES[0];
  const Icon = selected.icon;

  return (
    <section className="futuristic-panel">
      <div className="section-head">
        <div>
          <p className="eyebrow small">Soil</p>
          <h2>What is your soil made of?</h2>
        </div>
      </div>

      <div className="typeahead-wrap">
        {<LeafIcon className="typeahead-icon" />}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && filtered.length) {
              onChange(filtered[0].id);
              setQuery("");
              setFocused(false);
            }
          }}
          placeholder="Type a soil (sandy, loam, clay…)"
          className="typeahead-input"
        />
      </div>

      {focused && query.length > 0 ? (
        <div className="typeahead-list">
          {filtered.length === 0 ? (
            <div className="p-3 text-xs text-muted-foreground">No soil types match</div>
          ) : (
            filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onChange(s.id);
                  setQuery("");
                  setFocused(false);
                }}
                className={`typeahead-option ${
                  s.id === value ? "selected" : ""
                }`}
              >
                {s.icon}
                <div className="flex-1">
                  <div className="font-medium">{s.label}</div>
                  <span className="text-[10px] text-muted-foreground block">
                    {s.note}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      ) : null}

      <div className="mt-4">
        <div className="flex items-baseline gap-2 mb-2">
          <span className="font-semibold text-sm">{selected.label}</span>
        </div>
        <div className="icon-grid">
          <div className="data-card">
            <span className="label">Available water</span>
            <span className="value">{selected.awc}</span>
            <span className="note">per metre of soil</span>
          </div>
          <div className="data-card">
            <span className="label">Drainage</span>
            <span className="value" style={{ fontSize: "12px" }}>
              {selected.note.split(",")[0]}
            </span>
            <span className="note">behaviour profile</span>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground mt-3 leading-tight">
          Saqi uses this to convert raw probe readings into plant-available water %.
        </p>
      </div>
    </section>
  );
}
