export function getApiKeyHeaders(apiKey: string): HeadersInit {
  return {
    "x-anthropic-api-key": apiKey,
  };
}

export async function fetchWithApiKey(
  url: string,
  apiKey: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("x-anthropic-api-key", apiKey);

  return fetch(url, {
    ...init,
    headers,
  });
}
