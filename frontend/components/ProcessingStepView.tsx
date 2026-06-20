"use client";

import type { ReactNode } from "react";

export type ProcessingStepId =
  | "parse"
  | "extract-resume"
  | "extract-jd"
  | "match";

type StepConfig = {
  id: ProcessingStepId;
  label: string;
  description: string;
  icon: ReactNode;
};

export const PROCESSING_STEPS: StepConfig[] = [
  {
    id: "parse",
    label: "Reading your resume",
    description: "Extracting text from your PDF so we can analyze every section.",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
      </svg>
    ),
  },
  {
    id: "extract-resume",
    label: "Understanding your experience",
    description: "Mapping skills, roles, and achievements into structured data.",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
      </svg>
    ),
  },
  {
    id: "extract-jd",
    label: "Understanding the role",
    description: "Identifying required and nice-to-have skills from the job description.",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.379A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.379m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0M12 12.75h.008v.008H12v-.008Z" />
      </svg>
    ),
  },
  {
    id: "match",
    label: "Calculating your fit",
    description: "Comparing your profile against role requirements to produce your score.",
    icon: (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
      </svg>
    ),
  },
];

type ProcessingStepProps = {
  activeStep: ProcessingStepId | null;
  completedSteps: ProcessingStepId[];
  error: string | null;
  onBack: () => void;
  resumeFileName?: string;
  roleHint?: string;
};

function StepIndicator({
  step,
  index,
  isComplete,
  isActive,
  isFuture,
}: {
  step: StepConfig;
  index: number;
  isComplete: boolean;
  isActive: boolean;
  isFuture: boolean;
}) {
  return (
    <li
      className={`relative flex gap-4 animate-fade-in-up ${
        isFuture ? "opacity-50" : "opacity-100"
      }`}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {index < PROCESSING_STEPS.length - 1 && (
        <span
          className={`absolute left-[1.375rem] top-11 h-[calc(100%-0.5rem)] w-0.5 -translate-x-1/2 rounded-full transition-colors duration-500 ${
            isComplete ? "bg-primary/40" : "bg-border"
          }`}
          aria-hidden="true"
        />
      )}

      <div
        className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 transition-all duration-300 ${
          isComplete
            ? "border-primary bg-primary text-white shadow-[var(--shadow-button)]"
            : isActive
              ? "border-primary bg-primary-tint text-primary shadow-[0_0_0_4px_rgb(109_40_217_/_0.12)]"
              : "border-border bg-white text-muted"
        }`}
      >
        {isComplete ? (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        ) : isActive ? (
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        ) : (
          step.icon
        )}
      </div>

      <div
        className={`min-w-0 flex-1 pb-8 transition-all duration-300 ${
          isActive ? "rounded-xl border border-primary/20 bg-primary-tint/40 p-4 -ml-1 pl-5" : "pt-2.5"
        }`}
      >
        <div className="flex items-center gap-2">
          <p
            className={`text-sm font-semibold ${
              isActive || isComplete ? "text-ink" : "text-muted"
            }`}
          >
            {step.label}
          </p>
          {isActive && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
              In progress
            </span>
          )}
          {isComplete && (
            <span className="rounded-full bg-success-tint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-success">
              Done
            </span>
          )}
        </div>
        {(isActive || isComplete) && (
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            {step.description}
          </p>
        )}
      </div>
    </li>
  );
}

export default function ProcessingStepView({
  activeStep,
  completedSteps,
  error,
  onBack,
  resumeFileName,
  roleHint,
}: ProcessingStepProps) {
  const totalSteps = PROCESSING_STEPS.length;
  const completedCount =
    completedSteps.length + (activeStep && !completedSteps.includes(activeStep) ? 0 : 0);
  const progressPercent = Math.round(
    ((completedSteps.length + (activeStep ? 0.35 : 0)) / totalSteps) * 100,
  );

  const activeConfig = PROCESSING_STEPS.find((s) => s.id === activeStep);

  return (
    <div className="mx-auto w-full max-w-2xl px-2 py-10 sm:py-14">
      <div className="animate-scale-in text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-tint">
          <div className="relative flex h-10 w-10 items-center justify-center">
            <span className="absolute inset-0 animate-pulse-soft rounded-full bg-primary/20" />
            <svg className="relative h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
            </svg>
          </div>
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Analyzing your fit
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          {activeConfig
            ? activeConfig.description
            : "Comparing your resume against the job description."}
        </p>
      </div>

      {(resumeFileName || roleHint) && (
        <div className="animate-fade-in-up mx-auto mt-8 flex max-w-lg flex-wrap items-center justify-center gap-2">
          {resumeFileName && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-sm">
              <svg className="h-3.5 w-3.5 text-primary" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              {resumeFileName}
            </span>
          )}
          {roleHint && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-sm">
              <svg className="h-3.5 w-3.5 text-primary" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.379A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.379m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
              {roleHint}
            </span>
          )}
        </div>
      )}

      <div className="card-elevated animate-fade-in-up mt-8 overflow-hidden" style={{ animationDelay: "120ms" }}>
        <div className="border-b border-border bg-accent-soft px-6 py-4">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-muted">
              Step {Math.min(completedCount + 1, totalSteps)} of {totalSteps}
            </span>
            <span className="text-primary">{progressPercent}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <ol className="px-6 py-6 sm:px-8">
          {PROCESSING_STEPS.map((step, index) => {
            const isComplete = completedSteps.includes(step.id);
            const isActive = activeStep === step.id;
            const isFuture = !isComplete && !isActive;

            return (
              <StepIndicator
                key={step.id}
                step={step}
                index={index}
                isComplete={isComplete}
                isActive={isActive}
                isFuture={isFuture}
              />
            );
          })}
        </ol>
      </div>

      {!error && activeStep && (
        <p className="mt-6 text-center text-xs text-muted">
          This usually takes 15–30 seconds depending on resume length.
        </p>
      )}

      {error && (
        <div className="animate-fade-in-up mt-8 rounded-2xl border border-destructive-tint bg-destructive-tint p-5">
          <div className="flex gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-destructive">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-destructive">Something went wrong</p>
              <p className="mt-1 text-sm text-destructive/90">{error}</p>
              <button
                type="button"
                onClick={onBack}
                className="focus-ring mt-4 rounded-lg bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm transition-colors hover:bg-gray-50"
              >
                Back to input
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
