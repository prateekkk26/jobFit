import { computeMatchScore } from "@/lib/matching/score";
import { JDSchema } from "@/lib/schemas/jd";
import { ResumeSchema } from "@/lib/schemas/resume";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const resumeResult = ResumeSchema.safeParse(body?.resume);
    const jdResult = JDSchema.safeParse(body?.jd);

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

    const matchResult = computeMatchScore(resumeResult.data, jdResult.data);
    return Response.json(matchResult);
  } catch {
    return Response.json({ error: "Failed to compute match score" }, { status: 500 });
  }
}
