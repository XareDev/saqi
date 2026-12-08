import { normalizePlot } from "@/lib/defaults";
import { listPlots, upsertPlot } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const plots = await listPlots();
  return Response.json({ plots }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const plot = normalizePlot(body);
    await upsertPlot(plot);
    return Response.json(
      { plot },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "Invalid plot payload" }, { status: 400 });
  }
}
