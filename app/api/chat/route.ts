import {
  buildSystemPrompt,
  localAnswer,
  type ChatContext,
  type Ranking,
} from "@/lib/chat";
import { CROPS, getCrop } from "@/lib/crops";
import { DEFAULT_PLOT_ID } from "@/lib/defaults";
import { fetchClimate, fetchForecast } from "@/lib/power";
import { scoreCrop } from "@/lib/scoring";
import { getOrCreatePlot, listReadings } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface IncomingMessage {
  role?: string;
  content?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      plotId?: string;
      message?: string;
      history?: IncomingMessage[];
    };

    const message = String(body.message ?? "").trim().slice(0, 800);
    if (!message) {
      return Response.json({ error: "message is required" }, { status: 400 });
    }

    const plotId =
      typeof body.plotId === "string" && body.plotId.length >= 3
        ? body.plotId
        : DEFAULT_PLOT_ID;

    const plot = await getOrCreatePlot(plotId);
    const crop = getCrop(plot.cropId);

    const [climate, forecast, readings] = await Promise.all([
      fetchClimate(plot.lat, plot.lon),
      fetchForecast(plot.lat, plot.lon),
      listReadings(plot.id, Date.now() - 48 * 60 * 60 * 1000, 100),
    ]);

    const verdict = scoreCrop(crop, climate, plot);
    const decision = readings.length ? readings[readings.length - 1].decision : null;

    const rankings: Ranking[] = CROPS.map((candidate) => {
      const candidateVerdict = scoreCrop(candidate, climate, plot);
      return {
        cropId: candidate.id,
        name: candidate.name,
        emoji: candidate.emoji,
        score: candidateVerdict.score,
        window: candidateVerdict.window.label,
      };
    }).sort((a, b) => b.score - a.score);

    const context: ChatContext = { plot, verdict, decision, forecast, rankings };
    const local = localAnswer(message, context);

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Response.json(local, { headers: { "Cache-Control": "no-store" } });
    }

    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (m) =>
              m &&
              (m.role === "user" || m.role === "assistant") &&
              typeof m.content === "string",
          )
          .slice(-6)
          .map((m) => ({ role: m.role, content: (m.content as string).slice(0, 800) }))
      : [];

    const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(
      /\/$/,
      "",
    );
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          max_tokens: 340,
          messages: [
            { role: "system", content: buildSystemPrompt(context) },
            ...history,
            { role: "user", content: message },
          ],
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!response.ok) throw new Error(`LLM responded ${response.status}`);
      const json = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const reply = json.choices?.[0]?.message?.content?.trim();
      if (!reply) throw new Error("Empty LLM reply");

      return Response.json(
        { ...local, reply, engine: "llm" },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch {
      return Response.json(local, { headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    return Response.json({ error: "Could not answer" }, { status: 400 });
  }
}
