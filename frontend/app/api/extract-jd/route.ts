import { extractJDData } from "@/lib/ai/extract";
import { requireApiKey } from "@/lib/api/requireApiKey";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const apiKeyOrResponse = requireApiKey(request);
    if (apiKeyOrResponse instanceof Response) {
      return apiKeyOrResponse;
    }

    const body = await request.json();
    const text = body?.text;

    if (typeof text !== "string" || !text.trim()) {
      return Response.json(
        { error: "Missing or empty text field in request body" },
        { status: 400 },
      );
    }

    const result = await extractJDData(apiKeyOrResponse, text.trim());
    return Response.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to extract job description data";

    return Response.json({ error: message }, { status: 500 });
  }
}
