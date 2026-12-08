"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CROPS, getCrop } from "@/lib/crops";
import type { Crop } from "@/lib/types";
import { LeafIcon, SunIcon, DropletIcon, GaugeIcon } from "./ui";

export interface CropPickerProps {
  value: string;
  onChange: (id: string) => void;
}

const ICONS: Record<string, React.ReactNode> = {
  tomato: <DropletIcon className="icon" />,
  "date-palm": <SunIcon className="icon" />,
  "durum-wheat": <GaugeIcon className="icon" />,
  potato: <DropletIcon className="icon" />,
  onion: <GaugeIcon className="icon" />,
  olive: <LeafIcon className="icon" />,
  watermelon: <SunIcon className="icon" />,
  pepper: <DropletIcon className="icon" />,
  barley: <LeafIcon className="icon" />,
  citrus: <SunIcon className="icon" />,
};

export default function CropPicker({ value, onChange }: CropPickerProps) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return CROPS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nameAr.includes(q) ||
        c.nameFr.toLowerCase().includes(q) ||
        c.varieties.toLowerCase().includes(q)
    );
  }, [query]);

  const selected = getCrop(value);
  const Icon = ICONS[selected.id] ?? <LeafIcon className="icon" />;

  useEffect(() => {
    if (focused && inputRef.current) inputRef.current.focus();
  }, [focused]);

  const handlePick = useCallback(
    (id: string) => {
      onChange(id);
      setQuery("");
      setFocused(false);
    },
    [onChange]
  );

  return (
    <section className="futuristic-panel">
      <div className="section-head">
        <div>
          <p className="eyebrow small">Crop</p>
          <h2>What are you planting?</h2>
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
              handlePick(filtered[0].id);
            }
          }}
          placeholder="Type a crop (tomato, date palm, wheat…)"
          className="typeahead-input"
        />
      </div>

      {focused && query.length > 0 ? (
        <div className="typeahead-list">
          {filtered.length === 0 ? (
            <div className="p-3 text-xs text-muted-foreground">No crops match</div>
          ) : (
            filtered.map((crop) => (
              <button
                key={crop.id}
                type="button"
                onClick={() => handlePick(crop.id)}
                className={`typeahead-option ${
                  crop.id === value ? "selected" : ""
                }`}
              >
                <span className="text-xl">{crop.emoji}</span>
                <div className="flex-1">
                  <div className="font-medium">{crop.name}</div>
                  <span className="text-[10px] text-muted-foreground block">
                    {crop.nameAr} · {crop.nameFr}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      ) : null}

      <div className="mt-4">
        <div className="flex items-baseline gap-2 mb-2">
          <span className="font-semibold text-sm">{selected.name}</span>
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            {selected.emoji}
          </span>
        </div>
        <div className="icon-grid">
          <div className="data-card">
            <span className="label">Water need</span>
            <span className="value">{selected.waterNeedMm[0]}–{selected.waterNeedMm[1]} mm</span>
            <span className="note">seasonal demand</span>
          </div>
          <div className="data-card">
            <span className="label">Light</span>
            <span className="value">{selected.radiation}</span>
            <span className="note">radiation preference</span>
          </div>
          <div className="data-card">
            <span className="label">Salt tolerance</span>
            <span className="value">{selected.salinityECe} dS/m</span>
            <span className="note">ECe threshold</span>
          </div>
          <div className="data-card">
            <span className="label">Root depth</span>
            <span className="value">{selected.rootDepthM} m</span>
            <span className="note">active root zone</span>
          </div>
          <div className="data-card">
            <span className="label">Trigger</span>
            <span className="value">
              {Math.round(selected.trigger.vegetative * 100)}%
            </span>
            <span className="note">vegetative stage</span>
          </div>
          <div className="data-card">
            <span className="label">Varieties</span>
            <span className="value" style={{ fontSize: "12px" }}>
              {selected.varieties}
            </span>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground mt-3 leading-tight">
          {selected.tip}
        </p>
      </div>
    </section>
  );
}
