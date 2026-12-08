"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCrop } from "@/lib/crops";
import { makePlot } from "@/lib/defaults";
import type {
  AlertItem,
  Calibration,
  Forecast,
  IrrigationDecision,
  Plot,
  Reading,
  Verdict,
} from "@/lib/types";
import CalibrationModal from "./CalibrationModal";
import ChatPanel from "./ChatPanel";
import PlotForm from "./PlotForm";
import { ClimateChart, HistoryChart, MoistureBar, ScoreRing } from "./charts";
import {
  AlertIcon,
  ArrowIcon,
  BoltIcon,
  CheckIcon,
  CopyIcon,
  CpuIcon,
  DropletIcon,
  FactorBar,
  GaugeIcon,
  LeafIcon,
  OrbitIcon,
  PauseIcon,
  PlayIcon,
  RainIcon,
  RefreshIcon,
  SectionHead,
  SlidersIcon,
  SparkIcon,
  Stat,
  ThermometerIcon,
} from "./ui";

const PLOT_KEY = "saqi.plot.v1";

const verdictKey = (p: Plot) =>
  `saqi.verdict.${p.id}.${p.cropId}.${p.lat.toFixed(2)}.${p.lon.toFixed(2)}.${p.waterSource}.${p.soil}.${p.ec ?? "na"}`;

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* keep the status message */
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

function ago(ts: number | null): string {
  if (!ts) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function Dashboard() {
  const [plot, setPlot] = useState<Plot>(() => makePlot());
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [decision, setDecision] = useState<IrrigationDecision | null>(null);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [verdictLoading, setVerdictLoading] = useState(true);
  const [verdictError, setVerdictError] = useState<string | null>(null);
  const [nodeError, setNodeError] = useState<string | null>(null);
  const [raw, setRaw] = useState(2450);
  const [auto, setAuto] = useState(false);
  const [sending, setSending] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [booted, setBooted] = useState(false);
  const bootRef = useRef(false);

  const crop = getCrop(plot.cropId);
  const lastReading = readings.length ? readings[readings.length - 1] : null;
  const moisture = lastReading?.moisturePct ?? null;
  const trigger = Math.round(crop.trigger[plot.stage] * 100);
  const nodeLive =
    lastReading?.source === "probe" && Date.now() - lastReading.ts < 5 * 60 * 1000;
  const nodeState = nodeLive
    ? "live"
    : lastReading?.source === "replay"
      ? "replay"
      : "offline";

  const savePlot = useCallback(async (p: Plot) => {
    const { plot: saved } = await api<{ plot: Plot }>("/api/plots", {
      method: "POST",
      body: JSON.stringify(p),
    });
    return saved;
  }, []);

  const loadVerdict = useCallback(async (p: Plot) => {
    setVerdictLoading(true);
    setVerdictError(null);
    const key = verdictKey(p);
    try {
      const next = await api<Verdict>(`/api/plots/${p.id}/verdict`);
      setVerdict(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage may be full or blocked */
      }
    } catch (error) {
      let usedCache = false;
      try {
        const cached = localStorage.getItem(key);
        if (cached) {
          setVerdict(JSON.parse(cached) as Verdict);
          usedCache = true;
        }
      } catch {
        /* ignore */
      }
      setVerdictError(
        usedCache
          ? "Live NASA fetch failed — showing the last cached verdict for this plot."
          : error instanceof Error
            ? error.message
            : "Could not score this plot.",
      );
    } finally {
      setVerdictLoading(false);
    }
  }, []);

  const loadReadings = useCallback(async (p: Plot, seedIfEmpty = false) => {
    try {
      let list = (
        await api<{ readings: Reading[] }>(`/api/plots/${p.id}/readings?hours=48`)
      ).readings;

      if (!list.length && seedIfEmpty) {
        await api("/api/replay", {
          method: "POST",
          body: JSON.stringify({ plotId: p.id, scenario: "drydown" }),
        });
        list = (
          await api<{ readings: Reading[] }>(`/api/plots/${p.id}/readings?hours=48`)
        ).readings;
      }

      setReadings(list);
      setDecision(list.length ? list[list.length - 1].decision : null);
      setNodeError(null);
    } catch (error) {
      setNodeError(error instanceof Error ? error.message : "Could not load telemetry.");
    }
  }, []);

  const loadForecast = useCallback(async (p: Plot) => {
    try {
      const { forecast: next } = await api<{ forecast: Forecast }>(
        `/api/plots/${p.id}/forecast`,
      );
      setForecast(next);
    } catch {
      /* the decision still works with the ET0 default */
    }
  }, []);

  useEffect(() => {
    if (bootRef.current) return;
    bootRef.current = true;

    let initial = makePlot();
    try {
      const stored = localStorage.getItem(PLOT_KEY);
      if (stored) initial = makePlot(JSON.parse(stored) as Partial<Plot>);
    } catch {
      /* first visit */
    }

    setPlot(initial);
    void (async () => {
      try {
        await savePlot(initial);
        localStorage.setItem(PLOT_KEY, JSON.stringify(initial));
      } catch {
        /* the API may still be warming up */
      }
      await Promise.allSettled([
        loadVerdict(initial),
        loadReadings(initial, true),
        loadForecast(initial),
      ]);
      setBooted(true);
    })();
  }, [loadForecast, loadReadings, loadVerdict, savePlot]);

  useEffect(() => {
    if (!booted) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void loadReadings(plot);
    }, 12000);
    return () => clearInterval(timer);
  }, [booted, plot, loadReadings]);

  const pushReading = useCallback(
    async (value: number) => {
      setSending(true);
      try {
        const next = await api<IrrigationDecision & { moisturePct: number }>(
          "/api/readings",
          {
            method: "POST",
            body: JSON.stringify({ plotId: plot.id, raw: value }),
          },
        );
        setDecision(next);
        setNodeError(null);
        await loadReadings(plot);
      } catch (error) {
        setNodeError(error instanceof Error ? error.message : "Reading failed.");
      } finally {
        setSending(false);
      }
    },
    [plot, loadReadings],
  );

  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => {
      setRaw((prev) => {
        const next = Math.max(620, prev - 26);
        void pushReading(next);
        return next;
      });
    }, 4200);
    return () => clearInterval(timer);
  }, [auto, pushReading]);

  const applyPatch = useCallback(
    async (patch: Partial<Plot>, analyze = false) => {
      const next = makePlot({ ...plot, ...patch });
      setPlot(next);
      try {
        localStorage.setItem(PLOT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      try {
        await savePlot(next);
      } catch {
        /* ignore, the UI still works */
      }
      if (analyze) {
        void loadVerdict(next);
        void loadForecast(next);
      }
    },
    [plot, savePlot, loadVerdict, loadForecast],
  );

  const runReplay = useCallback(
    async (scenario: "drydown" | "rain") => {
      setReplaying(true);
      try {
        const result = await api<{ latest?: Reading }>("/api/replay", {
          method: "POST",
          body: JSON.stringify({ plotId: plot.id, scenario }),
        });
        await loadReadings(plot);
        if (result.latest) setRaw(result.latest.raw);
        setAuto(false);
      } catch (error) {
        setNodeError(error instanceof Error ? error.message : "Replay failed.");
      } finally {
        setReplaying(false);
      }
    },
    [plot, loadReadings],
  );

  const saveCalibration = useCallback(
    (calibration: Calibration) => {
      void applyPatch({ calibration }, false);
    },
    [applyPatch],
  );

  const copyId = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(plot.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  }, [plot.id]);

  const alerts = useMemo<AlertItem[]>(() => {
    const list: AlertItem[] = [];
    const last = readings.length ? readings[readings.length - 1] : null;

    if (!last) {
      list.push({
        level: "info",
        title: "No probe reading yet",
        detail: "Send a simulated reading or run the 48-hour replay to wake the field node.",
      });
    } else {
      if (last.source === "replay") {
        list.push({
          level: "info",
          title: "Replay data loaded",
          detail: "This curve is synthetic demo telemetry. Send a probe reading to go live.",
        });
      }
      if (last.moisturePct < last.decision.triggerPct) {
        list.push({
          level: "danger",
          title: `Root zone ${last.moisturePct}% — below the ${last.decision.triggerPct}% trigger`,
          detail: last.decision.reason,
        });
      }
      if (last.source === "probe" && Date.now() - last.ts > 2 * 60 * 60 * 1000) {
        list.push({
          level: "warn",
          title: "Field node silent",
          detail: `Last probe reading was ${ago(last.ts)}.`,
        });
      }
      if (last.decision.action === "delay") {
        list.push({
          level: "info",
          title: "Irrigation delayed for rain",
          detail: last.decision.reason,
        });
      }
    }

    if (verdict && verdict.score < 55) {
      list.push({
        level: "warn",
        title: "Crop fit is marginal",
        detail: verdict.headline,
      });
    }

    const salinity = verdict?.factors.find((f) => f.key === "salinity");
    if (salinity && salinity.score < 12) {
      list.push({
        level: "info",
        title: "Salinity risk flagged",
        detail: salinity.detail,
      });
    }

    if (verdict && verdict.climate.extremeMax > 42) {
      list.push({
        level: "info",
        title: `Heat extreme ${Math.round(verdict.climate.extremeMax)} °C`,
        detail: "Recorded in the 25-year normals for this planting window.",
      });
    }

    return list.slice(0, 4);
  }, [readings, verdict]);

  const verdictTone = verdict
    ? verdict.score >= 78
      ? "good"
      : verdict.score >= 62
        ? "ok"
        : verdict.score >= 45
          ? "warn"
          : "bad"
    : "ok";

  return (
    <div className="app">
      <div className="bg-glow" aria-hidden />

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Saqi home">
          <span className="brand-mark">
            <LeafIcon />
          </span>
          <span className="brand-text">
            <strong>Saqi</strong>
            <small>ساقي · plot intelligence</small>
          </span>
        </a>

        <nav className="topnav" aria-label="Sections">
          <a href="#verdict">Verdict</a>
          <a href="#node">Field node</a>
          <a href="#method">Method</a>
        </nav>

        <div className="top-actions">
          <span className={`status ${nodeLive ? "live" : ""}`}>
            <i />
            {nodeLive ? "Node live" : "Awaiting node"}
          </span>
          <button type="button" className="btn ghost" onClick={() => setCalOpen(true)}>
            <SlidersIcon /> Calibrate
          </button>
        </div>
      </header>

      <main className="page" id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" /> NASA POWER × root-zone probe
            </p>
            <h1>
              Is this soil <em>smartly put</em> for this crop?
            </h1>
            <p className="lede">
              Saqi turns 25 years of NASA climate normals into a planting verdict, then
              corrects it with a live moisture probe. Coordinates in, decision out.
            </p>
            <div className="hero-chips">
              <span className="chip">
                <OrbitIcon /> 9 km satellite grid
              </span>
              <span className="chip">
                <DropletIcon /> live root zone
              </span>
              <span className="chip">
                <BoltIcon /> no API keys
              </span>
            </div>
          </div>

          <div className="hero-stats">
            <div>
              <span>Fit score</span>
              <strong>
                {verdict?.score ?? "—"}
                <small>/100</small>
              </strong>
            </div>
            <div>
              <span>Annual rain</span>
              <strong>
                {verdict ? Math.round(verdict.climate.annualRainMm) : "—"}
                <small>mm</small>
              </strong>
            </div>
            <div>
              <span>Window mean</span>
              <strong>
                {verdict ? verdict.climate.seasonMeanT : "—"}
                <small>°C</small>
              </strong>
            </div>
          </div>
        </section>

        <section className="card plotbar" id="plot">
          <PlotForm plot={plot} busy={verdictLoading} onPatch={applyPatch} />
        </section>

        <div className="grid">
          <div className="stack">
            <section className="card verdict" id="verdict">
              <SectionHead
                eyebrow="Plot verdict"
                title={
                  <>
                    {crop.emoji} {crop.name}
                    <span className="title-ar">{crop.nameAr}</span>
                  </>
                }
                right={
                  verdict ? (
                    <span className="pill subtle">{verdict.window.label}</span>
                  ) : null
                }
              />

              {verdictLoading ? (
                <div className="verdict-skeleton">
                  <div className="skeleton ring-skeleton" />
                  <div className="skeleton-lines">
                    <i className="skeleton" />
                    <i className="skeleton" />
                    <i className="skeleton short" />
                  </div>
                </div>
              ) : verdict ? (
                <>
                  <div className="verdict-top">
                    <ScoreRing score={verdict.score} />
                    <div className="verdict-copy">
                      <span className={`verdict-label ${verdictTone}`}>
                        {verdict.label}
                      </span>
                      <h3>{verdict.headline}</h3>
                      <p className="muted">
                        Best window: {verdict.window.label} ·{" "}
                        {verdict.window.months.length} months · scored on the{" "}
                        {verdict.meta.period}.
                      </p>
                      <p className="source">
                        {verdict.meta.source}
                        {verdict.meta.cached ? " · cached" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="factors">
                    {verdict.factors.map((factor) => (
                      <FactorBar key={factor.key} factor={factor} />
                    ))}
                  </div>

                  <div className="actions">
                    <h3>
                      <SparkIcon /> Field notes
                    </h3>
                    <ul>
                      {verdict.actions.map((action) => (
                        <li key={action}>
                          <CheckIcon />
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <div className="error-box">
                  <AlertIcon />
                  <div>
                    <strong>No verdict for this plot</strong>
                    <p>{verdictError ?? "Try another location or crop."}</p>
                    <button type="button" onClick={() => void loadVerdict(plot)}>
                      Retry
                    </button>
                  </div>
                </div>
              )}

              {verdictError && verdict ? (
                <p className="error-text">{verdictError}</p>
              ) : null}
            </section>

            <section className="card climate">
              <SectionHead
                eyebrow="25-year normals"
                title="Climate fingerprint"
                right={<span className="pill subtle">NASA POWER · AG</span>}
              />
              {verdict ? (
                <>
                  <div className="stat-grid four">
                    <Stat
                      label="Annual rain"
                      value={`${Math.round(verdict.climate.annualRainMm)} mm`}
                    />
                    <Stat
                      label="Window rain"
                      value={`${verdict.climate.seasonRainMm} mm`}
                    />
                    <Stat
                      label="Radiation"
                      value={`${verdict.climate.seasonRad} MJ`}
                    />
                    <Stat
                      label="Recorded max"
                      value={`${Math.round(verdict.climate.extremeMax)} °C`}
                    />
                  </div>
                  <ClimateChart climate={verdict.climate} />
                  <p className="source">
                    Monthly means for the plot's grid cell · {verdict.meta.period} ·
                    precipitation is mm/day, radiation MJ/m²/day.
                  </p>
                </>
              ) : (
                <div className="chart-empty">
                  <p>Climate normals appear after the first analysis.</p>
                </div>
              )}
            </section>
          </div>

          <div className="stack">
            <section className="card node" id="node">
              <SectionHead
                eyebrow="Field node · Wokwi ESP32"
                title="Root-zone probe"
                right={
                  <span className={`pill ${nodeLive ? "live" : "subtle"}`}>
                    <i />
                    {nodeState}
                  </span>
                }
              />

              <div className="moisture">
                <div className="moisture-num">
                  {moisture != null ? Math.round(moisture) : "—"}
                  <span>%</span>
                </div>
                <div className="moisture-copy">
                  <strong>
                    {moisture == null
                      ? "Waiting for a reading"
                      : moisture < trigger
                        ? "Below the irrigation trigger"
                        : "Above the irrigation trigger"}
                  </strong>
                  <span>plant-available water in the root zone</span>
                </div>
              </div>

              <MoistureBar value={moisture} trigger={trigger} />

              <div className="stat-grid">
                <Stat label="Raw ADC" value={raw} />
                <Stat label="Trigger" value={`${trigger}%`} />
                <Stat
                  label="Calibration"
                  value={`${plot.calibration.dry} / ${plot.calibration.wet}`}
                />
                <Stat label="Last seen" value={ago(lastReading?.ts ?? null)} />
              </div>

              <div className="sim">
                <div className="sim-head">
                  <label htmlFor="raw-slider">Simulate probe</label>
                  <span>{raw} ADC</span>
                </div>
                <input
                  id="raw-slider"
                  type="range"
                  min={400}
                  max={4095}
                  step={10}
                  value={raw}
                  onChange={(e) => setRaw(Number(e.target.value))}
                />
                <div className="sim-actions">
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => void pushReading(raw)}
                    disabled={sending}
                  >
                    {sending ? <span className="spinner" /> : <CpuIcon />}
                    {sending ? "Sending…" : "Send reading"}
                  </button>
                  <button
                    type="button"
                    className={`btn ghost ${auto ? "active" : ""}`}
                    onClick={() => setAuto((value) => !value)}
                  >
                    {auto ? <PauseIcon /> : <PlayIcon />}
                    {auto ? "Stop dry-down" : "Auto dry-down"}
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => void runReplay("drydown")}
                    disabled={replaying}
                  >
                    <RefreshIcon />
                    {replaying ? "Replaying…" : "Replay 48h"}
                  </button>
                </div>
              </div>

              {nodeError ? <p className="error-text">{nodeError}</p> : null}

              <div className="device">
                <div>
                  <span>Device ID</span>
                  <code>{plot.id}</code>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={copyId}
                  aria-label="Copy device ID"
                >
                  {copied ? <CheckIcon /> : <CopyIcon />}
                </button>
              </div>

              <p className="source">
                Firmware is real; the probe is emulated in Wokwi. The sketch posts to{" "}
                <code>/api/readings</code>.
              </p>
            </section>

            <section className="card irrigation">
              <SectionHead
                eyebrow="Decision engine"
                title="Irrigation call"
                right={
                  decision ? (
                    <span className={`pill ${decision.action}`}>{decision.action}</span>
                  ) : null
                }
              />

              {decision ? (
                <>
                  <div className="irrigation-body">
                    <div className="irrigation-big">
                      {decision.action === "irrigate" ? (
                        <>
                          <strong>{decision.durationMin}</strong>
                          <span>min of drip</span>
                        </>
                      ) : (
                        <>
                          <strong>
                            {decision.action === "delay"
                              ? 24
                              : decision.nextCheckHours}
                          </strong>
                          <span>
                            {decision.action === "delay"
                              ? "h hold for rain"
                              : "h to next check"}
                          </span>
                        </>
                      )}
                    </div>
                    <p>{decision.reason}</p>
                  </div>

                  <div className="stat-grid">
                    <Stat label="Rain 48 h" value={`${decision.rainNext48h} mm`} />
                    <Stat label="ET₀ today" value={`${decision.et0} mm`} />
                    <Stat label="Deficit" value={`${decision.deficitMm} mm`} />
                    <Stat label="Stage" value={plot.stage} />
                  </div>

                  <p className="source">
                    Forecast: {forecast?.source ?? "—"}
                    {forecast?.available === false ? " (offline, ET₀ defaulted)" : ""}
                  </p>
                </>
              ) : (
                <p className="muted">
                  Send a probe reading to get an irrigation decision with a duration and
                  a reason.
                </p>
              )}
            </section>

            <section className="card alerts">
              <SectionHead
                eyebrow="Signals"
                title="Alerts"
                right={<span className="pill subtle">{alerts.length}</span>}
              />
              <ul className="alert-list">
                {alerts.length ? (
                  alerts.map((alert, index) => (
                    <li key={`${alert.title}-${index}`} className={alert.level}>
                      <span className="alert-dot" />
                      <div>
                        <strong>{alert.title}</strong>
                        <p>{alert.detail}</p>
                      </div>
                    </li>
                  ))
                ) : (
                  <li className="info">
                    <span className="alert-dot" />
                    <div>
                      <strong>All clear</strong>
                      <p>No threshold crossed in the last 48 hours.</p>
                    </div>
                  </li>
                )}
              </ul>
            </section>
          </div>
        </div>

        <div className="grid2">
          <section className="card history">
            <SectionHead
              eyebrow="Telemetry"
              title="Moisture · last 48 hours"
              right={<span className="pill subtle">{readings.length} readings</span>}
            />
            <HistoryChart readings={readings} triggerPct={trigger} />
            <div className="history-actions">
              <button
                type="button"
                className="btn ghost"
                onClick={() => void runReplay("drydown")}
                disabled={replaying}
              >
                <RefreshIcon /> Dry-down curve
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => void runReplay("rain")}
                disabled={replaying}
              >
                <RainIcon /> Rain event
              </button>
            </div>
          </section>

          <ChatPanel plotId={plot.id} />
        </div>

        <section className="method" id="method">
          <div className="method-head">
            <p className="eyebrow small">Method</p>
            <h2>Satellite scale, root-zone truth.</h2>
            <p className="muted">
              NASA POWER tells you what the climate has done for 25 years. The probe tells
              you what this soil is doing right now. Saqi refuses to confuse the two.
            </p>
          </div>

          <div className="method-grid">
            <div>
              <span>01</span>
              <h3>
                <OrbitIcon /> Coordinates in
              </h3>
              <p>
                NASA POWER returns monthly temperature, rain, radiation and humidity for
                the plot's grid cell. No key, no cost.
              </p>
            </div>
            <div>
              <span>02</span>
              <h3>
                <GaugeIcon /> Crop model
              </h3>
              <p>
                Ten Algerian crops scored on temperature, water balance, solar resource and
                salinity — weighted to 100.
              </p>
            </div>
            <div>
              <span>03</span>
              <h3>
                <ThermometerIcon /> Probe correction
              </h3>
              <p>
                A Wokwi ESP32 posts raw ADC. Two-point calibration turns it into available
                water and an irrigation call.
              </p>
            </div>
          </div>

          <div className="disclosure">
            <AlertIcon />
            <p>
              <strong>Simulation disclosure:</strong> the firmware is real and flashes to a
              physical ESP32; the soil probe is emulated in Wokwi. Replay data is labelled
              in the alerts.
            </p>
          </div>
        </section>

        <footer className="footer">
          <div className="brand small">
            <span className="brand-mark">
              <LeafIcon />
            </span>
            <div>
              <strong>Saqi</strong>
              <small>ساقي</small>
            </div>
          </div>
          <p>
            Built for the CS club hackathon · Next.js · NASA POWER (open, CC BY 4.0) ·
            Open-Meteo (CC BY 4.0)
          </p>
          <div className="footer-links">
            <a
              href="https://power.larc.nasa.gov/docs/services/api/temporal/climatology/"
              target="_blank"
              rel="noreferrer"
            >
              NASA POWER docs <ArrowIcon />
            </a>
            <a href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer">
              Open-Meteo docs <ArrowIcon />
            </a>
          </div>
        </footer>
      </main>

      <CalibrationModal
        plot={plot}
        open={calOpen}
        latestRaw={lastReading?.raw ?? null}
        onClose={() => setCalOpen(false)}
        onSave={saveCalibration}
      />
    </div>
  );
}
