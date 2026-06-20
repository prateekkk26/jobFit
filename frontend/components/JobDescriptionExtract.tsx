"use client";

import { useState } from "react";

export default function JobDescriptionExtract({
  onStructuredDataChange,
}: {
  onStructuredDataChange?: (data: unknown) => void;
}) {
  const [jdText, setJdText] = useState("");
  const [structuredData, setStructuredData] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleExtract() {
    if (!jdText.trim()) {
      setError("Paste a job description first.");
      return;
    }

    setLoading(true);
    setError(null);
    setStructuredData(null);
    onStructuredDataChange?.(null);

    try {
      const response = await fetch("/api/extract-jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: jdText }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Request failed");
        return;
      }

      setStructuredData(data);
      onStructuredDataChange?.(data);
    } catch {
      setError("Failed to extract structured data.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <textarea
        value={jdText}
        onChange={(event) => setJdText(event.target.value)}
        placeholder="Paste a job description here…"
        rows={8}
        className="w-full rounded-xl border border-border bg-white p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      />

      <button
        type="button"
        onClick={handleExtract}
        disabled={loading || !jdText.trim()}
        className="w-fit rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Extracting…" : "Extract structured data"}
      </button>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}

      {structuredData !== null && (
        <pre className="max-h-96 overflow-auto rounded-xl border border-border bg-slate-50 p-4 font-mono text-xs leading-relaxed text-foreground">
          {JSON.stringify(structuredData, null, 2)}
        </pre>
      )}
    </section>
  );
}
