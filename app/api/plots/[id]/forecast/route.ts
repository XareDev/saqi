import { fetchForecast } from "@/lib/power";
import { getOrCreatePlot } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const plot = await getOrCreatePlot(id);
  const forecast = await fetchForecast(plot.lat, plot.lon);

  return Response.json(
    { plotId: plot.id, forecast },
    { headers: { "Cache-Control": "no-store" } },
  );
}
