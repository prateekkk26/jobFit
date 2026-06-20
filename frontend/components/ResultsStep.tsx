"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import ScoreGauge from "@/components/ScoreGauge";
import { fetchWithApiKey } from "@/lib/api/fetchWithApiKey";
import type { JD, MatchResult, Resume } from "@/lib/matching/score";

type ResultsStepProps = {
  matchResult: MatchResult;
  resume: Resume;
  jd: JD;
  apiKey: string;
  onStartOver: () => void;
};

function SkillChip({
  label,
  variant,
  title,
}: {
  label: string;
  variant: "matched" | "missing" | "inferred";
  title?: string;
}) {
  if (variant === "matched") {
    return (
      <span
        title={title}
        className="rounded-md bg-primary-tint px-2 py-0.5 text-[11px] font-medium text-primary"
      >
        {label}
      </span>
    );
  }

  if (variant === "inferred") {
    return (
      <span
        title={title}
        className="rounded-md border border-dashed border-primary/50 bg-white px-2 py-0.5 text-[11px] font-medium text-primary"
      >
        {label}
      </span>
    );
  }

  return (
    <span className="rounded-md border border-border bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-muted">
      {label}
    </span>
  );
}

function SkillMatchBar({
  label,
  matched,
  total,
}: {
  label: string;
  matched: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((matched / total) * 100) : 0;

  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-muted">
          {matched}/{total}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function CompactSkillSection({
  title,
  matched,
  missing,
  inferredSet,
}: {
  title: string;
  matched: string[];
  missing: string[];
  inferredSet: Set<string>;
}) {
  const inferredCaption =
    "Found in your experience, not listed as a skill";

  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
      </h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {matched.map((skill) => (
          <SkillChip
            key={`matched-${skill}`}
            label={skill}
            variant={inferredSet.has(skill) ? "inferred" : "matched"}
            title={inferredSet.has(skill) ? inferredCaption : undefined}
          />
        ))}
        {missing.map((skill) => (
          <SkillChip key={`missing-${skill}`} label={skill} variant="missing" />
        ))}
        {matched.length === 0 && missing.length === 0 && (
          <span className="text-xs text-muted">None listed</span>
        )}
      </div>
    </div>
  );
}

const markdownComponents = {
  h1: ({ children }: { children?: React.ReactNode }) => (
    <h1 className="mb-3 text-lg font-bold text-ink">{children}</h1>
  ),
  h2: ({ children }: { children?: React.ReactNode }) => (
    <h2 className="mb-2 mt-6 border-b border-border pb-2 text-base font-bold text-ink first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }: { children?: React.ReactNode }) => (
    <h3 className="mb-2 mt-4 text-sm font-semibold text-ink">{children}</h3>
  ),
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="mb-3 text-sm leading-relaxed text-ink/90">{children}</p>
  ),
  strong: ({ children }: { children?: React.ReactNode }) => (
    <strong className="font-semibold text-ink">{children}</strong>
  ),
  blockquote: ({ children }: { children?: React.ReactNode }) => (
    <blockquote className="my-3 rounded-lg border-l-4 border-primary/30 bg-primary-tint/30 px-4 py-2 text-sm text-ink/80">
      {children}
    </blockquote>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="mb-3 list-disc space-y-1 pl-5 text-sm">{children}</ul>
  ),
  li: ({ children }: { children?: React.ReactNode }) => (
    <li className="leading-relaxed">{children}</li>
  ),
};

export default function ResultsStep({
  matchResult,
  resume,
  jd,
  apiKey,
  onStartOver,
}: ResultsStepProps) {
  const [suggestions, setSuggestions] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const suggestionsEndRef = useRef<HTMLDivElement>(null);
  const hasStartedRef = useRef(false);

  const inferredSet = new Set(matchResult.matchedFromExperience);

  const requiredTotal =
    matchResult.matchedRequired.length + matchResult.missingRequired.length;
  const niceTotal =
    matchResult.matchedNiceToHave.length + matchResult.missingNiceToHave.length;

  const streamSuggestions = useCallback(async () => {
    setStreaming(true);
    setStreamError(null);
    setSuggestions("");

    try {
      const response = await fetchWithApiKey("/api/suggest-stream", apiKey, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jd, matchResult }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          (data as { error?: string }).error ?? "Failed to start stream",
        );
      }

      if (!response.body) {
        throw new Error("No response body received.");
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
            return;
          }

          let parsed: { text?: string; error?: string };
          try {
            parsed = JSON.parse(payload) as { text?: string; error?: string };
          } catch {
            throw new Error("Received malformed response from server.");
          }

          if (parsed.error) {
            throw new Error(parsed.error);
          }

          if (parsed.text) {
            setSuggestions((current) => (current ?? "") + parsed.text);
          }
        }
      }
    } catch (err) {
      setStreamError(
        err instanceof Error ? err.message : "Failed to generate suggestions.",
      );
    } finally {
      setStreaming(false);
    }
  }, [apiKey, resume, jd, matchResult]);

  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    void streamSuggestions();
  }, [streamSuggestions]);

  useEffect(() => {
    if (streaming && suggestionsEndRef.current) {
      suggestionsEndRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [suggestions, streaming]);

  const roleTitle = jd.title;
  const roleCompany = jd.company;

  return (
    <div className="mx-auto w-full max-w-6xl px-2 py-6 sm:py-8">
      {/* Top bar */}
      <div className="animate-fade-in-up mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Analysis complete
          </p>
          <h2 className="mt-1 text-xl font-bold text-ink sm:text-2xl">
            {roleTitle}
            {roleCompany && (
              <span className="font-normal text-muted"> · {roleCompany}</span>
            )}
          </h2>
        </div>
        <button
          type="button"
          onClick={onStartOver}
          className="focus-ring rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm transition-colors hover:bg-gray-50"
        >
          Start over
        </button>
      </div>

      {/* Split layout */}
      <div className="grid gap-6 lg:grid-cols-[minmax(280px,320px)_1fr] lg:items-start">
        {/* Left: score + skills — sticky on desktop */}
        <aside className="animate-fade-in-up space-y-4 lg:sticky lg:top-20" style={{ animationDelay: "80ms" }}>
          <div className="card-elevated p-5">
            <ScoreGauge score={matchResult.score} size="compact" />

            <div className="mt-6 space-y-4 border-t border-border pt-5">
              <SkillMatchBar
                label="Required skills"
                matched={matchResult.matchedRequired.length}
                total={requiredTotal}
              />
              <SkillMatchBar
                label="Nice to have"
                matched={matchResult.matchedNiceToHave.length}
                total={niceTotal}
              />
            </div>
          </div>

          <div className="card-elevated space-y-5 p-5">
            <CompactSkillSection
              title="Required"
              matched={matchResult.matchedRequired}
              missing={matchResult.missingRequired}
              inferredSet={inferredSet}
            />
            <CompactSkillSection
              title="Nice to have"
              matched={matchResult.matchedNiceToHave}
              missing={matchResult.missingNiceToHave}
              inferredSet={inferredSet}
            />
            {matchResult.matchedFromExperience.length > 0 && (
              <p className="text-[11px] leading-relaxed text-muted">
                Dashed chips were found in your experience but not listed as skills.
              </p>
            )}
          </div>
        </aside>

        {/* Right: suggestions panel — fills viewport */}
        <section
          className="animate-fade-in-up card-elevated flex min-h-[min(70vh,640px)] flex-col overflow-hidden lg:min-h-[calc(100vh-10rem)]"
          style={{ animationDelay: "160ms" }}
        >
          <div className="flex items-center justify-between border-b border-border bg-accent-soft px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-[var(--shadow-button)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456Z" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Tailored bullet suggestions
                </h3>
                <p className="text-xs text-muted">
                  Rewritten to align with this role — based only on your resume
                </p>
              </div>
            </div>
            {streaming && !streamError && (
              <span className="flex items-center gap-2 text-xs font-medium text-primary">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                Generating
              </span>
            )}
            {streamError && (
              <span className="text-xs font-medium text-destructive">
                Generation failed
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {streamError && (
              <div
                className={`rounded-xl border border-destructive-tint bg-destructive-tint p-4 ${
                  suggestions && suggestions.length > 0 ? "mb-4" : "flex min-h-[200px] flex-col items-center justify-center text-center"
                }`}
              >
                <p className="text-sm text-destructive">
                  Couldn&apos;t generate suggestions — {streamError}. Try again.
                </p>
                <button
                  type="button"
                  onClick={() => void streamSuggestions()}
                  disabled={streaming}
                  className="focus-ring mt-3 rounded-lg bg-white px-4 py-2 text-xs font-medium text-ink shadow-sm disabled:opacity-50"
                >
                  Retry
                </button>
              </div>
            )}

            {suggestions === null && !streamError && (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <p className="text-sm text-muted">Preparing suggestions…</p>
              </div>
            )}

            {suggestions !== null && suggestions.length === 0 && streaming && (
              <div className="space-y-3">
                <div className="h-4 w-3/4 animate-shimmer rounded-md" />
                <div className="h-4 w-full animate-shimmer rounded-md" />
                <div className="h-4 w-5/6 animate-shimmer rounded-md" />
              </div>
            )}

            {suggestions !== null && suggestions.length > 0 && (
              <div className="prose-suggestions max-w-none text-ink">
                <Markdown components={markdownComponents}>
                  {suggestions}
                </Markdown>
                {streaming && (
                  <span className="ml-0.5 inline-block h-4 w-2 animate-blink bg-primary align-middle" />
                )}
                <div ref={suggestionsEndRef} />
              </div>
            )}

            {suggestions !== null && suggestions.length > 0 && !streaming && (
              <div className="mt-6 flex items-center gap-2 rounded-lg border border-success/20 bg-success-tint px-4 py-3">
                <svg className="h-4 w-4 shrink-0 text-success" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
                <p className="text-xs text-ink/80">
                  Suggestions complete. Copy any rewrites you want to use on your resume.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
