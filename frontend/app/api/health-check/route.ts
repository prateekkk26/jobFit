import Anthropic from "@anthropic-ai/sdk";
import { createAnthropicClient } from "@/lib/ai/client";

function mapValidationError(error: unknown): { message: string; status: number } {
  if (error instanceof Anthropic.APIError) {
    if (error.status === 401) {
      return { message: "Invalid API key.", status: 401 };
    }
    if (error.status === 429) {
      return { message: "Rate limit exceeded. Try again shortly.", status: 429 };
    }
    if (error.status === 402) {
      return { message: "No credits available on this key.", status: 402 };
    }
    if (error.status === 503) {
      return { message: "Anthropic service is temporarily unavailable.", status: 503 };
    }
  }

  return { message: "Could not validate API key.", status: 401 };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const apiKey = body?.apiKey;

    if (typeof apiKey !== "string" || !apiKey.trim()) {
      return Response.json(
        { valid: false, message: "API key is required." },
        { status: 400 },
      );
    }

    const anthropic = createAnthropicClient(apiKey.trim());
    await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 20,
      messages: [
        { role: "user", content: "Say hello in exactly 3 words." },
      ],
    });

    return Response.json({ valid: true });
  } catch (error) {
    const { message, status } = mapValidationError(error);
    return Response.json({ valid: false, message }, { status });
  }
}
