"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { Plot } from "@/lib/types";
import { PinIcon, SunIcon } from "./ui";
import CropPicker from "./CropPicker";
import SoilPicker from "./SoilPicker";

const MapCropPicker = dynamic(() => import("./MapCropPicker"), { ssr: false });

export default function PlotForm({
  plot,
  busy,
  onPatch,
}: {
  plot: Plot;
  busy: boolean;
  onPatch: (patch: Partial<Plot>, analyze?: boolean) => void;
}) {
  return (
    <div className="plot-form">
      <div className="plot-fields">
        <MapCropPicker
          lat={plot.lat}
          lon={plot.lon}
          onChange={(lat, lon) => onPatch({ lat, lon }, true)}
        />

        <div className="field grow">
          <span>Crop</span>
          <CropPicker value={plot.cropId} onChange={(id) => onPatch({ cropId: id }, true)} />
        </div>

        <div className="field">
          <span>Water</span>
          <select
            value={plot.waterSource}
            onChange={(e) =>
              onPatch({ waterSource: e.target.value as Plot["waterSource"] }, true)
            }
            className="typeahead-input"
          >
            <option value="irrigated">Irrigated</option>
            <option value="rainfed">Rainfed</option>
          </select>
        </div>

        <div className="field grow">
          <span>Soil</span>
          <SoilPicker value={plot.soil} onChange={(id) => onPatch({ soil: id }, true)} />
        </div>

        <div className="field">
          <span>Stage</span>
          <select
            value={plot.stage}
            onChange={(e) =>
              onPatch({ stage: e.target.value as Plot["stage"] }, true)
            }
            className="typeahead-input"
          >
            <option value="seedling">Seedling</option>
            <option value="vegetative">Vegetative</option>
            <option value="flowering">Flowering</option>
            <option value="maturity">Maturity</option>
          </select>
        </div>

        <div className="field grow">
          <span>ECe (dS/m)</span>
          <input
            value={plot.ec == null ? "" : String(plot.ec)}
            placeholder="optional"
            inputMode="decimal"
            onChange={(e) => {
              const v = e.target.value.trim();
              onPatch({ ec: v === "" ? null : Number(v) }, true);
            }}
            onBlur={(e) => {
              const v = e.target.value.trim();
              onPatch({ ec: v === "" ? null : Number(v) }, true);
            }}
            className="typeahead-input"
          />
        </div>

        <button
          type="button"
          className="btn primary analyze"
          onClick={() => onPatch({}, true)}
          disabled={busy}
        >
          {busy ? <span className="spinner" aria-hidden /> : <SunIcon />}
          {busy ? "Scoring…" : "Run analysis"}
        </button>
      </div>
    </div>
  );
}
