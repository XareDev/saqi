/**
 * End-to-end smoke test against a running Saqi server.
 *   node scripts/smoke.mjs            # http://localhost:3100
 *   BASE=https://your-app.vercel.app node scripts/smoke.mjs
 */
const base = (process.env.BASE || "http://localhost:3100").replace(/\/$/, "");

async function call(path, init) {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text.slice(0, 300);
  }
  return { status: res.status, body };
}

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server did not start at ${base}`);
}

const PLOT = {
  id: "plot-biskra-tomato",
  name: "Biskra — Ziban",
  lat: 34.85,
  lon: 5.73,
  cropId: "tomato",
  waterSource: "irrigated",
  soil: "sandy",
  stage: "vegetative",
  ec: null,
  calibration: { dry: 3500, wet: 1200 },
};

const checks = [];
function check(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

await waitForServer();

const health = await call("/api/health");
check("health", health.status === 200 && health.body.ok === true, health.body.service);

const saved = await call("/api/plots", { method: "POST", body: JSON.stringify(PLOT) });
check("plot upsert", saved.status === 200 && saved.body.plot?.id === PLOT.id);

const verdict = await call(`/api/plots/${PLOT.id}/verdict`);
const v = verdict.body;
check(
  "verdict",
  verdict.status === 200 && typeof v.score === "number" && v.factors?.length === 4,
  v.score != null ? `${v.score}/100 · ${v.label} · ${v.window?.label}` : JSON.stringify(v).slice(0, 120),
);

const reading = await call("/api/readings", {
  method: "POST",
  body: JSON.stringify({ plotId: PLOT.id, raw: 2800 }),
});
const d = reading.body;
check(
  "probe ingest",
  reading.status === 200 && typeof d.irrigate === "boolean" && typeof d.durationMin === "number",
  `${d.action} · ${d.moisturePct}% · ${d.durationMin} min · ${d.reason?.slice(0, 70)}…`,
);

const history = await call(`/api/plots/${PLOT.id}/readings?hours=48`);
check(
  "history",
  history.status === 200 && Array.isArray(history.body.readings) && history.body.readings.length > 0,
  `${history.body.readings?.length} readings`,
);

const forecast = await call(`/api/plots/${PLOT.id}/forecast`);
check(
  "forecast",
  forecast.status === 200 && typeof forecast.body.forecast?.rainNext48h === "number",
  `${forecast.body.forecast?.rainNext48h} mm / 48 h · ${forecast.body.forecast?.source}`,
);

const chat = await call("/api/chat", {
  method: "POST",
  body: JSON.stringify({ plotId: PLOT.id, message: "Why this score?" }),
});
check(
  "chat",
  chat.status === 200 && typeof chat.body.reply === "string" && chat.body.reply.length > 20,
  `${chat.body.engine} · ${chat.body.lang} · ${chat.body.reply?.slice(0, 80)}…`,
);

const replay = await call("/api/replay", {
  method: "POST",
  body: JSON.stringify({ plotId: PLOT.id, scenario: "drydown" }),
});
check("replay", replay.status === 200 && replay.body.inserted === 25, `${replay.body.inserted} points`);

const after = await call(`/api/plots/${PLOT.id}/readings?hours=48`);
check(
  "replay history",
  after.status === 200 && after.body.readings.length >= 25,
  `${after.body.readings.length} readings`,
);

const failed = checks.filter((c) => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
