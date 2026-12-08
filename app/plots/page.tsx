"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { getCrop } from "@/lib/crops";
import {
  addZone,
  createBlankZone,
  fetchZoneVerdict,
  inputsKey,
  loadZones,
  patchZone,
  removeZone,
  scoreTone,
  verdictToSummary,
  type Zone,
} from "@/lib/zones";

type Fetching = "loading" | "failed";

export default function PlotsPage() {
  const router = useRouter();
  const [zones, setZones] = useState<Zone[]>([]);
  const [ready, setReady] = useState(false);
  const [fetching, setFetching] = useState<Record<string, Fetching>>({});
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    setZones(loadZones());
    setReady(true);
    return () => {
      alive.current = false;
    };
  }, []);

  /** Fetches a live verdict for one zone and caches it on the zone. */
  const refreshVerdict = useCallback(async (zone: Zone) => {
    if (!zone.cropId) return;
    setFetching((f) => ({ ...f, [zone.id]: "loading" }));
    try {
      const verdict = await fetchZoneVerdict(zone);
      const summary = verdictToSummary(verdict, zone);
      const next = patchZone(zone.id, { verdict: summary });
      if (!alive.current) return;
      // Merge by id so a zone deleted mid-request is not resurrected.
      setZones((cur) =>
        cur.map((z) => (z.id === zone.id ? next.find((n) => n.id === zone.id) ?? z : z)),
      );
      setFetching(({ [zone.id]: _done, ...rest }) => rest);
    } catch {
      if (alive.current) setFetching((f) => ({ ...f, [zone.id]: "failed" }));
    }
  }, []);

  // Fill in any verdict that is missing or computed from older inputs.
  // Sequential on purpose: each call hits NASA POWER / Open-Meteo upstream.
  useEffect(() => {
    if (!ready) return;
    const stale = zones.filter(
      (z) => z.cropId && (!z.verdict || z.verdict.inputsKey !== inputsKey(z)),
    );
    if (stale.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const z of stale) {
        if (cancelled || !alive.current) return;
        await refreshVerdict(z);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Run once after the zones are loaded; later edits happen on the detail page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const handleAdd = () => {
    const zone = createBlankZone(loadZones());
    addZone(zone);
    router.push(`/plots/${zone.id}`);
  };

  const handleRename = (id: string, name: string) => {
    const next = patchZone(id, { name });
    setZones(next);
  };

  const handleDelete = (id: string) => {
    setZones(removeZone(id));
    setFetching(({ [id]: _gone, ...rest }) => rest);
  };

  return (
    <div className="zpage">
      <div className="zpage-inner">
        <div className="zhead">
          <div>
            <h1>My zones</h1>
            <p>Each zone has its own location, crop, soil and irrigation verdict.</p>
          </div>
          <button type="button" onClick={handleAdd} className="clay-btn primary zbtn">
            <Plus size={16} /> Add zone
          </button>
        </div>

        <div className="zone-grid">
          {!ready
            ? [0, 1, 2].map((i) => (
                <div key={i} className="zone-card" aria-busy="true">
                  <div className="zone-skel" />
                  <div className="zone-skel" style={{ width: "40%" }} />
                  <div className="zone-skel" style={{ width: "80%" }} />
                </div>
              ))
            : zones.map((zone) => (
                <ZoneCard
                  key={zone.id}
                  zone={zone}
                  state={fetching[zone.id]}
                  onRename={handleRename}
                  onDelete={handleDelete}
                  onRetry={() => refreshVerdict(zone)}
                />
              ))}

          {ready && zones.length === 0 ? (
            <div className="zone-empty">
              <MapPin size={40} aria-hidden="true" />
              <h3>No zones yet</h3>
              <p>Add your first field zone, then pick its location, crop and soil.</p>
              <button type="button" onClick={handleAdd} className="clay-btn primary zbtn">
                <Plus size={16} /> Add zone
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ZoneCard({
  zone,
  state,
  onRename,
  onDelete,
  onRetry,
}: {
  zone: Zone;
  state: Fetching | undefined;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onRetry: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(zone.name);
  const [confirming, setConfirming] = useState(false);

  const crop = zone.cropId ? getCrop(zone.cropId) : null;
  // Only show a score that still matches the zone's current inputs.
  const verdict =
    zone.verdict && zone.verdict.inputsKey === inputsKey(zone) ? zone.verdict : null;
  const tone = scoreTone(verdict?.score);

  const save = () => {
    const name = draft.trim();
    if (name && name !== zone.name) onRename(zone.id, name.slice(0, 80));
    setEditing(false);
  };

  return (
    <article className="zone-card">
      <div className="zone-card-top">
        <span className="zone-emoji" aria-hidden="true">
          {crop ? crop.emoji : <MapPin size={22} />}
        </span>
        <div className="zone-id">
          {editing ? (
            <div className="zone-rename">
              <input
                className="clay-input"
                aria-label="Zone name"
                value={draft}
                autoFocus
                maxLength={80}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") save();
                  if (e.key === "Escape") {
                    setDraft(zone.name);
                    setEditing(false);
                  }
                }}
              />
              <button type="button" className="clay-btn zbtn sm" onClick={save} aria-label="Save name">
                <Check size={14} />
              </button>
              <button
                type="button"
                className="clay-btn zbtn sm"
                aria-label="Cancel rename"
                onClick={() => {
                  setDraft(zone.name);
                  setEditing(false);
                }}
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <div className="zone-name">{zone.name}</div>
          )}
          <div className="zone-crop">
            {crop ? crop.name : "No crop selected"} · {zone.lat.toFixed(3)}, {zone.lon.toFixed(3)}
          </div>
        </div>
      </div>

      <div>
        {!crop ? (
          <p className="zone-label" style={{ margin: 0 }}>
            Open the zone and choose a crop to get a verdict.
          </p>
        ) : verdict ? (
          <>
            <div className="zone-score-row">
              <span className={`zone-score tone-${tone}`}>
                {verdict.score}
                <small> / 100</small>
              </span>
              <span className="zone-label">{verdict.label}</span>
            </div>
            <div
              className="zone-bar"
              role="progressbar"
              aria-label="Verdict score"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={verdict.score}
              style={{ marginTop: "0.625rem" }}
            >
              <div className={`zone-bar-fill tone-${tone}`} style={{ width: `${verdict.score}%` }} />
            </div>
          </>
        ) : state === "failed" ? (
          <div className="zone-score-row">
            <span className="zone-label">Couldn’t load the verdict.</span>
            <button type="button" className="clay-btn zbtn sm" onClick={onRetry}>
              Retry
            </button>
          </div>
        ) : (
          <div aria-busy="true">
            <div className="zone-skel" />
            <span className="zone-label">Scoring against 25 years of climate…</span>
          </div>
        )}
      </div>

      <div className="zone-actions">
        {confirming ? (
          <>
            <button
              type="button"
              className="clay-btn zbtn sm solid-danger"
              onClick={() => onDelete(zone.id)}
            >
              <Trash2 size={14} /> Delete zone
            </button>
            <button type="button" className="clay-btn zbtn sm" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <Link href={`/plots/${zone.id}`} className="clay-btn primary zbtn sm">
              Open <ArrowRight size={14} />
            </Link>
            <button
              type="button"
              className="clay-btn zbtn sm"
              onClick={() => {
                setDraft(zone.name);
                setEditing(true);
              }}
              disabled={editing}
              aria-label={`Rename ${zone.name}`}
            >
              <Pencil size={14} /> Edit
            </button>
            <button
              type="button"
              className="clay-btn zbtn sm danger"
              onClick={() => setConfirming(true)}
              aria-label={`Delete ${zone.name}`}
            >
              <Trash2 size={14} />
            </button>
          </>
        )}
      </div>
    </article>
  );
}
