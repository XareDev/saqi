export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  return Response.json(
    { ok: true, service: "saqi", time: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
