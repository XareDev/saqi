import { getCrop } from "@/lib/crops";
import { DEFAULT_PLOT_ID } from "@/lib/defaults";
import { decideIrrigation, rawToMoisture } from "@/lib/irrigation";
import { fetchForecast } from "@/lib/power";
import { addReading, getOrCreatePlot } from "@/lib/store";
import type { Reading } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

/**
 * Probe ingest endpoint. This is the contract the Wokwi ESP32 sketch posts to:
 *   { "plotId": "plot-biskra-tomato", "raw": 2480 }
 * Returns the irrigation decision the device can act on.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      plotId?: string;
      raw?: number;
      ts?: number;
      dry?: number;
      wet?: number;
    };

    const raw = Number(body.raw);
    if (!Number.isFinite(raw)) {
      return Response.json(
        { error: "raw ADC value is required" },
        { status: 400, headers: CORS },
      );
    }

    const plotId =
      typeof body.plotId === "string" && body.plotId.length >= 3
        ? body.plotId
        : DEFAULT_PLOT_ID;
    const ts = Number.isFinite(Number(body.ts)) ? Number(body.ts) : Date.now();

    const plot = await getOrCreatePlot(plotId);
    const crop = getCrop(plot.cropId);

    const dry = Number(body.dry);
    const wet = Number(body.wet);
    const calibration =
      Number.isFinite(dry) && Number.isFinite(wet) && dry - wet >= 50
        ? { dry, wet }
        : plot.calibration;

    const clampedRaw = Math.min(4095, Math.max(0, raw));
    const moisturePct = rawToMoisture(clampedRaw, calibration);
    const forecast = await fetchForecast(plot.lat, plot.lon);
    const decision = decideIrrigation({
      plot,
      crop,
      moisturePct,
      forecast,
      now: ts,
    });

    const reading: Reading = {
      id: crypto.randomUUID(),
      plotId: plot.id,
      raw: clampedRaw,
      moisturePct: Math.round(moisturePct * 10) / 10,
      ts,
      decision,
      source: "probe",
    };

    await addReading(reading);

    return Response.json(
      {
        ...decision,
        plotId: plot.id,
        raw: clampedRaw,
        moisturePct: reading.moisturePct,
        ts,
      },
      { headers: { ...CORS, "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Could not process reading" },
      { status: 400, headers: CORS },
    );
  }
}
