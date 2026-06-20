import { generateSuggestions } from "@/lib/ai/suggest";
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

    const suggestions = await generateSuggestions(
      apiKeyOrResponse,
      resumeResult.data,
      jdResult.data,
      matchResult,
    );

    return Response.json({ suggestions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate suggestions";

    return Response.json({ error: message }, { status: 500 });
  }
}
