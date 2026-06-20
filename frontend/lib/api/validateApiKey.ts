export async function validateApiKey(apiKey: string): Promise<void> {
  const response = await fetch("/api/health-check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    valid?: boolean;
    message?: string;
    error?: string;
  };

  if (!response.ok || data.valid === false) {
    throw new Error(
      data.message ?? data.error ?? `Validation failed (${response.status})`,
    );
  }
}
