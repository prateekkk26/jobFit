"use client";

import { useCallback, useEffect, useState } from "react";
import ApiKeyGate from "@/components/ApiKeyGate";
import ProcessingStepView, {
  type ProcessingStepId,
} from "@/components/ProcessingStepView";
import ResultsStep from "@/components/ResultsStep";
import ResumeFileInput from "@/components/ResumeFileInput";
import { useApiKey } from "@/hooks/useApiKey";
import { fetchWithApiKey } from "@/lib/api/fetchWithApiKey";
import type { JD, MatchResult, Resume } from "@/lib/matching/score";

type FlowStep = "input" | "processing" | "results";

async function readError(response: Response, fallback: string) {
  const data = await response.json().catch(() => ({}));
  return (data as { error?: string }).error ?? fallback;
}

function InputStepBadge({
  step,
  label,
  done,
  active,
}: {
  step: number;
  label: string;
  done: boolean;
  active: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
        done
          ? "bg-primary-tint text-primary"
          : active
            ? "bg-white text-ink ring-2 ring-primary/30 shadow-sm"
            : "bg-gray-50 text-muted"
      }`}
    >
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
          done
            ? "bg-primary text-white"
            : active
              ? "bg-primary text-white"
              : "bg-border text-muted"
        }`}
      >
        {done ? (
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        ) : (
          step
        )}
      </span>
      {label}
    </div>
  );
}

function getActiveInputStep(
  isValidated: boolean,
  hasFile: boolean,
  hasJd: boolean,
): number | null {
  if (!isValidated) return 1;
  if (!hasFile) return 2;
  if (!hasJd) return 3;
  return null;
}

export default function JobFitFlow() {
  const {
    apiKey,
    setApiKey,
    isValidated,
    markValidated,
    clearValidation,
    hydrated,
  } = useApiKey();

  const [step, setStep] = useState<FlowStep>("input");
  const [file, setFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");

  const [resume, setResume] = useState<Resume | null>(null);
  const [jd, setJd] = useState<JD | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);

  const [activeStep, setActiveStep] = useState<ProcessingStepId | null>(null);
  const [completedSteps, setCompletedSteps] = useState<ProcessingStepId[]>([]);
  const [processingError, setProcessingError] = useState<string | null>(null);

  const resetAll = useCallback(() => {
    setStep("input");
    setFile(null);
    setJdText("");
    setResume(null);
    setJd(null);
    setMatchResult(null);
    setActiveStep(null);
    setCompletedSteps([]);
    setProcessingError(null);
  }, []);

  useEffect(() => {
    if (step !== "processing" || !file || !jdText.trim() || !apiKey) {
      return;
    }

    let cancelled = false;

    async function runPipeline() {
      try {
        setProcessingError(null);
        setCompletedSteps([]);
        setResume(null);
        setJd(null);
        setMatchResult(null);

        setActiveStep("parse");
        const formData = new FormData();
        formData.append("file", file!);

        const parseResponse = await fetch("/api/parse-resume", {
          method: "POST",
          body: formData,
        });

        if (!parseResponse.ok) {
          throw new Error(
            await readError(parseResponse, "Failed to read your resume."),
          );
        }

        const parseData = (await parseResponse.json()) as { text?: string };
        if (cancelled) return;

        setCompletedSteps((steps) => [...steps, "parse"]);

        setActiveStep("extract-resume");
        const resumeResponse = await fetchWithApiKey(
          "/api/extract-resume",
          apiKey,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: parseData.text ?? "" }),
          },
        );

        if (!resumeResponse.ok) {
          throw new Error(
            await readError(
              resumeResponse,
              resumeResponse.status === 401
                ? "Invalid or missing API key."
                : "Failed to understand your experience.",
            ),
          );
        }

        const resumeData = (await resumeResponse.json()) as Resume;
        if (cancelled) return;

        setCompletedSteps((steps) => [...steps, "extract-resume"]);

        setActiveStep("extract-jd");
        const jdResponse = await fetchWithApiKey("/api/extract-jd", apiKey, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: jdText.trim() }),
        });

        if (!jdResponse.ok) {
          throw new Error(
            await readError(
              jdResponse,
              jdResponse.status === 401
                ? "Invalid or missing API key."
                : "Failed to understand the job description.",
            ),
          );
        }

        const jdData = (await jdResponse.json()) as JD;
        if (cancelled) return;

        setCompletedSteps((steps) => [...steps, "extract-jd"]);

        setActiveStep("match");
        const matchResponse = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resume: resumeData, jd: jdData }),
        });

        if (!matchResponse.ok) {
          throw new Error(
            await readError(
              matchResponse,
              "Failed to calculate your fit score.",
            ),
          );
        }

        const matchData = (await matchResponse.json()) as MatchResult;
        if (cancelled) return;

        setCompletedSteps((steps) => [...steps, "match"]);
        setResume(resumeData);
        setJd(jdData);
        setMatchResult(matchData);
        setActiveStep(null);
        setStep("results");
      } catch (err) {
        if (cancelled) return;
        setProcessingError(
          err instanceof Error ? err.message : "Something went wrong.",
        );
        setActiveStep(null);
      }
    }

    void runPipeline();

    return () => {
      cancelled = true;
    };
  }, [step, file, jdText, apiKey]);

  const canAnalyze =
    hydrated && !!file && jdText.trim().length > 0 && isValidated;

  const hasJd = jdText.trim().length > 0;
  const activeInputStep = getActiveInputStep(isValidated, !!file, hasJd);

  if (step === "processing") {
    const roleHint =
      jdText.trim().split("\n")[0]?.slice(0, 60) ||
      "Job description";

    return (
      <ProcessingStepView
        activeStep={activeStep}
        completedSteps={completedSteps}
        error={processingError}
        onBack={resetAll}
        resumeFileName={file?.name}
        roleHint={roleHint}
      />
    );
  }

  if (step === "results" && resume && jd && matchResult) {
    return (
      <ResultsStep
        matchResult={matchResult}
        resume={resume}
        jd={jd}
        apiKey={apiKey}
        onStartOver={resetAll}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl py-8 sm:py-12">
      <div className="animate-fade-in-up mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          See how well you <span className="gradient-text">fit the job</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-muted">
          Upload your resume and paste a job description to get your match score
          and tailored bullet suggestions.
        </p>
      </div>

      <div className="animate-fade-in-up mb-6 flex flex-wrap items-center justify-center gap-2" style={{ animationDelay: "60ms" }}>
        <InputStepBadge step={1} label="Connect API key" done={isValidated} active={activeInputStep === 1} />
        <InputStepBadge step={2} label="Add resume" done={!!file} active={activeInputStep === 2} />
        <InputStepBadge step={3} label="Paste job description" done={hasJd} active={activeInputStep === 3} />
      </div>

      <div className="card-elevated animate-fade-in-up relative p-6 sm:p-8" style={{ animationDelay: "120ms" }}>
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <ApiKeyGate
            apiKey={apiKey}
            isValidated={isValidated}
            onApiKeyChange={setApiKey}
            onValidated={markValidated}
            onClearValidation={clearValidation}
          />
        </div>

        <div className="space-y-6 pt-10 sm:pt-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-tint text-xs font-bold text-primary">
                1
              </span>
              <label className="text-sm font-semibold text-ink">Your resume</label>
            </div>
            <div className="mt-3">
              <ResumeFileInput file={file} onFileChange={setFile} />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-tint text-xs font-bold text-primary">
                2
              </span>
              <label htmlFor="jd-text" className="text-sm font-semibold text-ink">
                Job description
              </label>
            </div>
            <textarea
              id="jd-text"
              value={jdText}
              onChange={(event) => setJdText(event.target.value)}
              placeholder="Paste the full job description here — include requirements, responsibilities, and preferred skills…"
              rows={8}
              className="focus-ring mt-3 w-full rounded-xl border border-border bg-white p-4 text-sm leading-relaxed text-ink transition-shadow focus:shadow-[0_0_0_3px_rgb(109_40_217_/_0.1)]"
            />
          </div>

          <div className="border-t border-border pt-2">
            <button
              type="button"
              disabled={!canAnalyze}
              onClick={() => setStep("processing")}
              className="focus-ring group relative w-full overflow-hidden rounded-xl bg-primary px-5 py-3.5 text-base font-semibold text-white shadow-[var(--shadow-button)] transition-all hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                Analyze my fit
                <svg className="h-4 w-4 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                </svg>
              </span>
            </button>
            {hydrated && !isValidated && (
              <p className="mt-3 text-center text-xs text-muted">
                Connect your Anthropic API key to continue
              </p>
            )}
            {hydrated && isValidated && (!file || !jdText.trim()) && (
              <p className="mt-3 text-center text-xs text-muted">
                Add a resume PDF and job description to continue
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
