import { anthropic } from "@/lib/ai/client";

export async function GET() {
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 20,
    messages: [
      { role: "user", content: "Say hello in exactly 3 words." },
    ],
  });

  return Response.json({ reply: message.content });
}