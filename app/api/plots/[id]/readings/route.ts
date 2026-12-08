import { listReadings } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const url = new URL(request.url);
  const hours = Math.min(
    24 * 30,
    Math.max(1, Number(url.searchParams.get("hours") ?? 48)),
  );
  const since = Date.now() - hours * 60 * 60 * 1000;
  const readings = await listReadings(id, since, 400);

  return Response.json(
    { plotId: id, hours, readings },
    { headers: { "Cache-Control": "no-store" } },
  );
}
