import { getCrop } from "@/lib/crops";
import { DEFAULT_PLOT_ID } from "@/lib/defaults";
import { decideIrrigation, moistureToRaw } from "@/lib/irrigation";
import { fetchForecast } from "@/lib/power";
import { addReading, getOrCreatePlot } from "@/lib/store";
import type { Reading } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Stage-safety fallback: writes a believable 48-hour moisture curve so the
 * dashboard still tells its story if Wokwi or the venue Wi-Fi fails.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      plotId?: string;
      scenario?: string;
    };

    const plotId =
      typeof body.plotId === "string" && body.plotId.length >= 3
        ? body.plotId
        : DEFAULT_PLOT_ID;
    const scenario = body.scenario === "rain" ? "rain" : "drydown";

    const plot = await getOrCreatePlot(plotId);
    const crop = getCrop(plot.cropId);
    const forecast = await fetchForecast(plot.lat, plot.lon);
    const now = Date.now();
    const points = 25;

    const readings: Reading[] = [];
    for (let i = 0; i < points; i += 1) {
      const ts = now - (points - 1 - i) * 2 * 60 * 60 * 1000;
      const progress = i / (points - 1);

      let moisture: number;
      if (scenario === "rain") {
        moisture =
          progress < 0.45
            ? 34 + progress * 18
            : 44 + (progress - 0.45) * 95;
      } else {
        moisture = 78 - progress * 52 + Math.sin(i * 1.7) * 1.6;
      }
      moisture = clamp(moisture, 8, 96);

      const raw = moistureToRaw(moisture, plot.calibration);
      const decision = decideIrrigation({
        plot,
        crop,
        moisturePct: moisture,
        forecast,
        now: ts,
      });

      readings.push({
        id: crypto.randomUUID(),
        plotId: plot.id,
        raw,
        moisturePct: Math.round(moisture * 10) / 10,
        ts,
        decision,
        source: "replay",
      });
    }

    for (const reading of readings) await addReading(reading);

    return Response.json(
      {
        plotId: plot.id,
        scenario,
        inserted: readings.length,
        latest: readings[readings.length - 1],
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "Replay failed" }, { status: 400 });
  }
}
