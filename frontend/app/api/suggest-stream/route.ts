import { generateSuggestionsStream } from "@/lib/ai/suggest";
import { requireApiKey } from "@/lib/api/requireApiKey";
import type { MatchResult } from "@/lib/matching/score";
import { JDSchema } from "@/lib/schemas/jd";
import { ResumeSchema } from "@/lib/schemas/resume";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const apiKeyOrResponse = requireApiKey(request);
    if (apiKeyOrResponse instanceof Response) {
      return apiKeyOrResponse;
    }

    const body = await request.json();
    const resumeResult = ResumeSchema.safeParse(body?.resume);
    const jdResult = JDSchema.safeParse(body?.jd);
    const matchResult = body?.matchResult as MatchResult | undefined;

    if (!resumeResult.success) {
      return Response.json(
        {
          error: `Invalid resume: ${resumeResult.error.issues.map((issue) => issue.message).join("; ")}`,
        },
        { status: 400 },
      );
    }

    if (!jdResult.success) {
      return Response.json(
        {
          error: `Invalid job description: ${jdResult.error.issues.map((issue) => issue.message).join("; ")}`,
        },
        { status: 400 },
      );
    }

    if (!matchResult || typeof matchResult.score !== "number") {
      return Response.json(
        { error: "Missing or invalid matchResult in request body" },
        { status: 400 },
      );
    }

    const stream = generateSuggestionsStream(
      apiKeyOrResponse,
      resumeResult.data,
      jdResult.data,
      matchResult,
    );

    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const text of stream.textStream) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ text })}\n\n`),
            );
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (err) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: String(err) })}\n\n`,
            ),
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to start suggestion stream";

    return Response.json({ error: message }, { status: 500 });
  }
}
