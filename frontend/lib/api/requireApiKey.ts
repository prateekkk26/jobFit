export function requireApiKey(request: Request): string | Response {
  const apiKey = request.headers.get("x-anthropic-api-key")?.trim();

  if (!apiKey) {
    return Response.json(
      {
        error:
          "Missing Anthropic API key. Please provide your API key to use this feature.",
      },
      { status: 401 },
    );
  }

  return apiKey;
}
