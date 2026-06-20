"use client";

import { useState } from "react";
import type { MatchResult } from "@/lib/matching/score";

type MatchScoreDebugProps = {
  resume: unknown;
  jd: unknown;
};

function SkillList({
  title,
  skills,
  variant,
}: {
  title: string;
  skills: string[];
  variant: "matched" | "missing" | "inferred";
}) {
  const colorClass =
    variant === "matched"
      ? "text-success"
      : variant === "missing"
        ? "text-destructive"
        : "text-amber-700";
  const bgClass =
    variant === "matched"
      ? "bg-success-tint"
      : variant === "missing"
        ? "bg-destructive-tint"
        : "bg-amber-50";

  return (
    <div>
      <h4 className={`text-sm font-semibold ${colorClass}`}>{title}</h4>
      {skills.length === 0 ? (
        <p className="mt-1 text-xs text-muted">None</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li
              key={skill}
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${bgClass} ${colorClass}`}
            >
              {skill}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MatchScoreDebug({ resume, jd }: MatchScoreDebugProps) {
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string | null>(null);
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [streamingSuggestions, setStreamingSuggestions] = useState<string | null>(
    null,
  );
  const [streamingError, setStreamingError] = useState<string | null>(null);
  const [streamingLoading, setStreamingLoading] = useState(false);

  async function handleComputeMatch() {
    if (!resume) {
      setError("Extract structured resume data first.");
      return;
    }

    if (!jd) {
      setError("Extract structured job description data first.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);
    setSuggestions(null);
    setSuggestionsError(null);
    setStreamingSuggestions(null);
    setStreamingError(null);

    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jd }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Request failed");
        return;
      }

      setResult(data);
    } catch {
      setError("Failed to compute match score.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateSuggestions() {
    if (!resume) {
      setSuggestionsError("Extract structured resume data first.");
      return;
    }

    if (!jd) {
      setSuggestionsError("Extract structured job description data first.");
      return;
    }

    if (!result) {
      setSuggestionsError("Compute match score first.");
      return;
    }

    setSuggestionsLoading(true);
    setSuggestionsError(null);
    setSuggestions(null);

    try {
      const response = await fetch("/api/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jd, matchResult: result }),
      });

      const data = await response.json();

      if (!response.ok) {
        setSuggestionsError(data.error ?? "Request failed");
        return;
      }

      setSuggestions(data.suggestions ?? "");
    } catch {
      setSuggestionsError("Failed to generate suggestions.");
    } finally {
      setSuggestionsLoading(false);
    }
  }

  async function handleGenerateSuggestionsStream() {
    if (!resume) {
      setStreamingError("Extract structured resume data first.");
      return;
    }

    if (!jd) {
      setStreamingError("Extract structured job description data first.");
      return;
    }

    if (!result) {
      setStreamingError("Compute match score first.");
      return;
    }

    setStreamingLoading(true);
    setStreamingError(null);
    setStreamingSuggestions("");

    try {
      const response = await fetch("/api/suggest-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jd, matchResult: result }),
      });

      if (!response.ok) {
        const data = await response.json();
        setStreamingError(data.error ?? "Request failed");
        return;
      }

      if (!response.body) {
        setStreamingError("No response body received.");
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const line = event.trim();
          if (!line.startsWith("data: ")) continue;

          const payload = line.slice(6);

          if (payload === "[DONE]") {
            setStreamingLoading(false);
            return;
          }

          const parsed = JSON.parse(payload) as {
            text?: string;
            error?: string;
          };

          if (parsed.error) {
            setStreamingError(parsed.error);
            setStreamingLoading(false);
            return;
          }

          if (parsed.text) {
            setStreamingSuggestions((current) => (current ?? "") + parsed.text);
          }
        }
      }

      setStreamingLoading(false);
    } catch {
      setStreamingError("Failed to stream suggestions.");
      setStreamingLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <button
        type="button"
        onClick={handleComputeMatch}
        disabled={loading || !resume || !jd}
        className="w-fit rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Computing…" : "Compute match score"}
      </button>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {result && (
        <div className="rounded-xl border border-border bg-white p-4 shadow-[var(--shadow-card)]">
          <p className="text-sm text-muted">Match score</p>
          <p className="mt-1 text-4xl font-bold text-foreground">
            {result.score}
            <span className="text-lg font-medium text-muted"> / 100</span>
          </p>

          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <SkillList
              title="Matched required skills"
              skills={result.matchedRequired}
              variant="matched"
            />
            <SkillList
              title="Missing required skills"
              skills={result.missingRequired}
              variant="missing"
            />
            <SkillList
              title="Matched nice-to-have skills"
              skills={result.matchedNiceToHave}
              variant="matched"
            />
            <SkillList
              title="Missing nice-to-have skills"
              skills={result.missingNiceToHave}
              variant="missing"
            />
            <SkillList
              title="Matched from experience (not explicitly listed as a skill)"
              skills={result.matchedFromExperience}
              variant="inferred"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleGenerateSuggestions}
          disabled={suggestionsLoading || streamingLoading || !resume || !jd || !result}
          className="w-fit rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {suggestionsLoading ? "Generating suggestions…" : "Generate suggestions"}
        </button>

        <button
          type="button"
          onClick={handleGenerateSuggestionsStream}
          disabled={suggestionsLoading || streamingLoading || !resume || !jd || !result}
          className="w-fit rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {streamingLoading
            ? "Generating (streaming)…"
            : "Generate suggestions (streaming)"}
        </button>
      </div>

      {suggestionsError && (
        <p className="text-sm text-destructive">{suggestionsError}</p>
      )}

      {streamingError && (
        <p className="text-sm text-destructive">{streamingError}</p>
      )}

      {suggestions !== null && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted">Non-streaming result</p>
          <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-slate-50 p-4 font-mono text-xs leading-relaxed text-foreground">
            {suggestions}
          </pre>
        </div>
      )}

      {streamingSuggestions !== null && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted">
            Streaming result
            {streamingLoading && (
              <span className="ml-2 animate-pulse text-accent">
                Generating…
              </span>
            )}
          </p>
          <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-slate-50 p-4 font-mono text-xs leading-relaxed text-foreground">
            {streamingSuggestions}
            {streamingLoading && (
              <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-accent align-middle" />
            )}
          </pre>
        </div>
      )}
    </section>
  );
}
