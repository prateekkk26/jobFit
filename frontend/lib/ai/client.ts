import Anthropic from "@anthropic-ai/sdk";

// ANTHROPIC_API_KEY in .env.local is no longer used — each request supplies
// the user's key via the x-anthropic-api-key header from the browser.

export function createAnthropicClient(apiKey: string): Anthropic {
  return new Anthropic({ apiKey });
}
