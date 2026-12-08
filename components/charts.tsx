"use client";

import type { Reading, VerdictClimate } from "@/lib/types";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function fmtHour(ts: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

export function ScoreRing({ score }: { score: number }) {
  const r = 66;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamp(score, 0, 100) / 100);

  return (
    <div className="ring">
      <svg viewBox="0 0 160 160" role="img" aria-label={`Fit score ${score} out of 100`}>
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c4f56d" />
            <stop offset="55%" stopColor="#8fd94a" />
            <stop offset="100%" stopColor="#5eead4" />
          </linearGradient>
        </defs>
        <circle cx="80" cy="80" r={r} className="ring-track" />
        <circle
          cx="80"
          cy="80"
          r={r}
          className="ring-value"
          stroke="url(#ringGrad)"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 80 80)"
        />
      </svg>
      <div className="ring-center">
        <strong>{score}</strong>
        <span>/100</span>
      </div>
    </div>
  );
}

export function ClimateChart({ climate }: { climate: VerdictClimate }) {
  const W = 640;
  const H = 244;
  const L = 36;
  const R = 14;
  const T = 20;
  const B = 32;
  const iw = W - L - R;
  const ih = H - T - B;

  const temps = climate.t2m;
  const tMin = Math.floor(Math.min(...temps) - 3);
  const tMax = Math.ceil(Math.max(...temps) + 3);
  const pMax = Math.max(...climate.precip, 0.8);
  const barW = (iw / 12) * 0.5;
  const win = new Set(climate.windowMonths.map((m) => m - 1));

  const x = (i: number) => L + (i + 0.5) * (iw / 12);
  const yT = (v: number) => T + (1 - (v - tMin) / (tMax - tMin)) * ih;
  const yP = (v: number) => T + ih - (v / pMax) * ih;

  const line = temps.map((v, i) => `${x(i)},${yT(v)}`).join(" ");
  const ticks = [0, 25, 50, 75, 100].map((p) => T + ih - (p / 100) * ih);

  return (
    <div className="chart climate-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly rainfall and temperature normals">
        {ticks.map((y, i) => (
          <line key={i} x1={L} x2={W - R} y1={y} y2={y} className="chart-grid" />
        ))}

        {climate.precip.map((v, i) => {
          const y = yP(v);
          return (
            <rect
              key={i}
              x={x(i) - barW / 2}
              y={y}
              width={barW}
              height={Math.max(1, T + ih - y)}
              rx={3}
              className={win.has(i) ? "rain-bar in" : "rain-bar"}
            />
          );
        })}

        <polyline points={line} className="temp-line" />
        {temps.map((v, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={yT(v)}
            r={win.has(i) ? 3.4 : 2.2}
            className={win.has(i) ? "temp-dot in" : "temp-dot"}
          />
        ))}

        {climate.months.map((m, i) => (
          <text key={m} x={x(i)} y={H - 10} textAnchor="middle" className="axis-label">
            {m.slice(0, 1)}
          </text>
        ))}

        {[tMin, Math.round((tMin + tMax) / 2), tMax].map((v) => (
          <text key={v} x={L - 8} y={yT(v) + 4} textAnchor="end" className="axis-label">
            {v}°
          </text>
        ))}
      </svg>
      <div className="chart-legend">
        <span>
          <i className="swatch rain" /> Rain (mm/day)
        </span>
        <span>
          <i className="swatch temp" /> Mean temperature (°C)
        </span>
        <span>
          <i className="swatch win" /> Planting window
        </span>
      </div>
    </div>
  );
}

export function HistoryChart({
  readings,
  triggerPct,
}: {
  readings: Reading[];
  triggerPct: number;
}) {
  if (!readings.length) {
    return (
      <div className="chart-empty">
        <p>No telemetry yet.</p>
        <span>Send a probe reading or run the 48-hour replay to populate this chart.</span>
      </div>
    );
  }

  const W = 640;
  const H = 220;
  const L = 34;
  const R = 14;
  const T = 18;
  const B = 28;
  const iw = W - L - R;
  const ih = H - T - B;

  const t0 = readings[0].ts;
  const t1 = Math.max(readings[readings.length - 1].ts, t0 + 60 * 60 * 1000);
  const x = (ts: number) => L + ((ts - t0) / (t1 - t0)) * iw;
  const y = (m: number) => T + (1 - clamp(m, 0, 100) / 100) * ih;

  const pts = readings.map((r) => [x(r.ts), y(r.moisturePct)] as const);
  const line = pts.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
  const area = `${line} L ${pts[pts.length - 1][0]} ${T + ih} L ${pts[0][0]} ${T + ih} Z`;

  return (
    <div className="chart history-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Root-zone moisture over the last 48 hours">
        <defs>
          <linearGradient id="moistGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(196,245,109,0.35)" />
            <stop offset="100%" stopColor="rgba(196,245,109,0)" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((p) => (
          <g key={p}>
            <line x1={L} x2={W - R} y1={y(p)} y2={y(p)} className="chart-grid" />
            <text x={L - 8} y={y(p) + 4} textAnchor="end" className="axis-label">
              {p}
            </text>
          </g>
        ))}

        <line
          x1={L}
          x2={W - R}
          y1={y(triggerPct)}
          y2={y(triggerPct)}
          className="trigger-line"
        />
        <text x={W - R} y={y(triggerPct) - 6} textAnchor="end" className="trigger-label">
          trigger {triggerPct}%
        </text>

        <path d={area} fill="url(#moistGrad)" />
        <path d={line} className="moist-line" />

        {readings.map((r) =>
          r.decision.irrigate ? (
            <circle
              key={`irr-${r.id}`}
              cx={x(r.ts)}
              cy={y(r.moisturePct)}
              r={3.2}
              className="irrigate-dot"
            />
          ) : null,
        )}

        <circle
          cx={pts[pts.length - 1][0]}
          cy={pts[pts.length - 1][1]}
          r={4}
          className="latest-dot"
        />

        <text x={L} y={H - 8} className="axis-label">
          {fmtHour(t0)}
        </text>
        <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle" className="axis-label">
          {fmtHour((t0 + t1) / 2)}
        </text>
        <text x={W - R} y={H - 8} textAnchor="end" className="axis-label">
          {fmtHour(t1)}
        </text>
      </svg>
      <div className="chart-legend">
        <span>
          <i className="swatch moist" /> Available water (%)
        </span>
        <span>
          <i className="swatch irrig" /> Irrigation trigger fired
        </span>
      </div>
    </div>
  );
}

export function MoistureBar({
  value,
  trigger,
}: {
  value: number | null;
  trigger: number;
}) {
  const v = value ?? 0;
  return (
    <div className="mbar">
      <div className="mbar-track">
        <div className="mbar-fill" style={{ width: `${clamp(v, 0, 100)}%` }} />
        <span className="mbar-trigger" style={{ left: `${clamp(trigger, 0, 100)}%` }}>
          <i />
        </span>
      </div>
      <div className="mbar-scale">
        <span>0%</span>
        <span>trigger {trigger}%</span>
        <span>100%</span>
      </div>
    </div>
  );
}
