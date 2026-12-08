"use client";

import { Droplets, Sun, Waves, ArrowDownToLine, Target, Thermometer, Sprout } from "lucide-react";
import { CROPS, RADIATION_RANGE } from "@/lib/crops";
import type { Crop, GrowthStage } from "@/lib/types";
import Typeahead from "./Typeahead";

export interface CropPickerProps {
  /** Selected crop id, or null for a zone that has no crop yet. */
  value: string | null;
  onChange: (id: string) => void;
  /** Growth stage, used to show the matching irrigation trigger. */
  stage?: GrowthStage;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function matchesCrop(c: Crop, q: string): boolean {
  return (
    c.name.toLowerCase().includes(q) ||
    c.nameFr.toLowerCase().includes(q) ||
    c.nameAr.includes(q) ||
    c.varieties.toLowerCase().includes(q) ||
    c.id.includes(q)
  );
}

/** Compact stat chip used on every option row. */
function Chip({ icon, children, title }: { icon: React.ReactNode; children: React.ReactNode; title: string }) {
  return (
    <span className="tp-chip" title={title}>
      {icon}
      {children}
    </span>
  );
}

function CropOption({ crop, stage }: { crop: Crop; stage: GrowthStage }) {
  return (
    <>
      <span className="tp-emoji" aria-hidden="true">
        {crop.emoji}
      </span>
      <span className="tp-body">
        <span className="tp-title">{crop.name}</span>
        <span className="tp-sub">
          {crop.nameFr} · <bdi>{crop.nameAr}</bdi>
        </span>
        <span className="tp-chips">
          <Chip icon={<Droplets size={12} />} title="Seasonal water need">
            {crop.waterNeedMm[0]}–{crop.waterNeedMm[1]} mm
          </Chip>
          <Chip icon={<Sun size={12} />} title="Radiation preference">
            {cap(crop.radiation)}
          </Chip>
          <Chip icon={<Waves size={12} />} title="Salinity threshold (ECe)">
            {crop.salinityECe} dS/m
          </Chip>
          <Chip icon={<ArrowDownToLine size={12} />} title="Root depth">
            {crop.rootDepthM} m
          </Chip>
          <Chip icon={<Target size={12} />} title={`Irrigation trigger, ${stage} stage`}>
            {Math.round(crop.trigger[stage] * 100)}%
          </Chip>
        </span>
      </span>
    </>
  );
}

export default function CropPicker({ value, onChange, stage = "vegetative" }: CropPickerProps) {
  const selected = value ? CROPS.find((c) => c.id === value) ?? null : null;
  const [radLo, radHi] = selected ? RADIATION_RANGE[selected.radiation] : [0, 0];

  return (
    <section className="picker" aria-label="Crop">
      <div className="picker-head">
        <span className="picker-eyebrow">Crop</span>
        <h3 className="picker-title">What are you planting?</h3>
      </div>

      <Typeahead<Crop>
        items={CROPS}
        getId={(c) => c.id}
        matches={matchesCrop}
        selectedId={selected?.id ?? null}
        onSelect={(c) => onChange(c.id)}
        renderOption={(c) => <CropOption crop={c} stage={stage} />}
        placeholder="Search crops — tomato, date palm, blé, زيتون…"
        label="Search crops"
        emptyText="No crop matches that search."
        icon={<Sprout size={18} />}
      />

      {selected ? (
        <div className="picker-summary" aria-live="polite">
          <div className="picker-summary-head">
            <span className="tp-emoji lg" aria-hidden="true">
              {selected.emoji}
            </span>
            <div>
              <div className="picker-summary-name">{selected.name}</div>
              <div className="tp-sub">
                {selected.nameFr} · <bdi>{selected.nameAr}</bdi>
              </div>
            </div>
          </div>

          <div className="icon-grid">
            <div className="data-card">
              <span className="label">
                <Droplets size={12} /> Water need
              </span>
              <span className="value">
                {selected.waterNeedMm[0]}–{selected.waterNeedMm[1]} mm
              </span>
              <span className="note">per growing season</span>
            </div>
            <div className="data-card">
              <span className="label">
                <Sun size={12} /> Radiation
              </span>
              <span className="value">{cap(selected.radiation)}</span>
              <span className="note">
                prefers {radLo}–{radHi} MJ/m²/day
              </span>
            </div>
            <div className="data-card">
              <span className="label">
                <Waves size={12} /> Salinity
              </span>
              <span className="value">{selected.salinityECe} dS/m</span>
              <span className="note">yield declines above this ECe</span>
            </div>
            <div className="data-card">
              <span className="label">
                <ArrowDownToLine size={12} /> Root depth
              </span>
              <span className="value">{selected.rootDepthM} m</span>
              <span className="note">active root zone</span>
            </div>
            <div className="data-card">
              <span className="label">
                <Target size={12} /> Trigger
              </span>
              <span className="value">{Math.round(selected.trigger[stage] * 100)}%</span>
              <span className="note">irrigate below this, {stage} stage</span>
            </div>
            <div className="data-card">
              <span className="label">
                <Thermometer size={12} /> Optimal temp
              </span>
              <span className="value">
                {selected.optimal[0]}–{selected.optimal[1]} °C
              </span>
              <span className="note">monthly mean</span>
            </div>
          </div>

          <p className="picker-note">
            <strong>Varieties:</strong> {selected.varieties}. {selected.tip}
          </p>
        </div>
      ) : (
        <div className="picker-empty">
          <Sprout size={20} aria-hidden="true" />
          <span>No crop selected yet. Search above and pick one to score this zone.</span>
        </div>
      )}
    </section>
  );
}
