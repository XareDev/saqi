import { getCrop } from "@/lib/crops";
import { fetchClimate } from "@/lib/power";
import { scoreCrop } from "@/lib/scoring";
import { getOrCreatePlot } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const url = new URL(request.url);

  try {
    const plot = await getOrCreatePlot(id, {
      name: url.searchParams.get("name") ?? undefined,
      lat: url.searchParams.has("lat") ? Number(url.searchParams.get("lat")) : undefined,
      lon: url.searchParams.has("lon") ? Number(url.searchParams.get("lon")) : undefined,
      cropId: url.searchParams.get("cropId") ?? undefined,
    });

    const crop = getCrop(plot.cropId);
    const climate = await fetchClimate(plot.lat, plot.lon);
    const verdict = scoreCrop(crop, climate, plot);

    return Response.json(verdict, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Climate service unavailable for these coordinates" },
      { status: 502 },
    );
  }
}
