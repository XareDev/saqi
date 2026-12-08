"use client";

import { useEffect, useState } from "react";
import type { Calibration, Plot } from "@/lib/types";

export default function CalibrationModal({
  plot,
  open,
  latestRaw,
  onClose,
  onSave,
}: {
  plot: Plot;
  open: boolean;
  latestRaw: number | null;
  onClose: () => void;
  onSave: (calibration: Calibration) => void;
}) {
  const [dry, setDry] = useState(String(plot.calibration.dry));
  const [wet, setWet] = useState(String(plot.calibration.wet));

  useEffect(() => {
    if (!open) return;
    setDry(String(plot.calibration.dry));
    setWet(String(plot.calibration.wet));
  }, [open, plot.calibration.dry, plot.calibration.wet]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const d = Number(dry);
  const w = Number(wet);
  const valid =
    Number.isFinite(d) &&
    Number.isFinite(w) &&
    d - w >= 50 &&
    d <= 4095 &&
    w >= 0 &&
    w <= 4095;

  const preview =
    valid && latestRaw != null
      ? Math.min(100, Math.max(0, ((d - latestRaw) / (d - w)) * 100))
      : null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <p className="eyebrow small">Sensor</p>
            <h2 id="cal-title">Two-point calibration</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <p className="muted">
          Capacitive probes drift with soil texture and salinity. Record the raw ADC in
          dry air, then in saturated soil. Saqi maps every reading against these two
          points instead of trusting a factory curve.
        </p>

        <div className="cal-grid">
          <label className="field">
            <span>Dry raw ADC</span>
            <input
              value={dry}
              inputMode="numeric"
              onChange={(e) => setDry(e.target.value)}
            />
            {latestRaw != null ? (
              <button type="button" className="link" onClick={() => setDry(String(latestRaw))}>
                Use current ({latestRaw})
              </button>
            ) : null}
          </label>
          <label className="field">
            <span>Wet raw ADC</span>
            <input
              value={wet}
              inputMode="numeric"
              onChange={(e) => setWet(e.target.value)}
            />
            {latestRaw != null ? (
              <button type="button" className="link" onClick={() => setWet(String(latestRaw))}>
                Use current ({latestRaw})
              </button>
            ) : null}
          </label>
        </div>

        <div className="cal-preview">
          <span>Mapping</span>
          <code>moisture = (dry − raw) / (dry − wet)</code>
          {preview != null ? (
            <strong>{Math.round(preview)}% with the latest raw value</strong>
          ) : (
            <strong>Enter two valid points to preview.</strong>
          )}
        </div>

        {!valid ? (
          <p className="error-text">Dry must be at least 50 counts above wet.</p>
        ) : null}

        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!valid}
            onClick={() => {
              onSave({ dry: d, wet: w });
              onClose();
            }}
          >
            Save calibration
          </button>
        </div>
      </div>
    </div>
  );
}
