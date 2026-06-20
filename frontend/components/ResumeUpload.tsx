"use client";

import { useRef, useState } from "react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function validateFile(file: File): string | null {
  const isPdf =
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf");

  if (!isPdf) {
    return "Only PDF files are allowed.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "File must be 5MB or smaller.";
  }

  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function UploadIcon() {
  return (
    <svg
      className="h-6 w-6 text-accent"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
      />
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg
      className="h-5 w-5 text-accent"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125V5.25a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 5.25v13.5A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V14.25Z"
      />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0 text-destructive"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin text-accent-foreground"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export default function ResumeUpload({
  onStructuredDataChange,
}: {
  onStructuredDataChange?: (data: unknown) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [structuredData, setStructuredData] = useState<unknown>(null);
  const [structuredLoading, setStructuredLoading] = useState(false);
  const [structuredError, setStructuredError] = useState<string | null>(null);

  function clearResults() {
    setExtractedText(null);
    setErrorMessage(null);
    setStructuredData(null);
    setStructuredError(null);
    onStructuredDataChange?.(null);
  }

  function handleFileSelect(selected: File | null) {
    clearResults();

    if (!selected) {
      setFile(null);
      setValidationError(null);
      return;
    }

    const error = validateFile(selected);
    setFile(error ? null : selected);
    setValidationError(error);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    handleFileSelect(event.target.files?.[0] ?? null);
  }

  function handleDragOver(event: React.DragEvent) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setIsDragging(false);
    handleFileSelect(event.dataTransfer.files?.[0] ?? null);
  }

  function handleClearFile() {
    setFile(null);
    setValidationError(null);
    clearResults();
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function handleAnalyze() {
    if (!file) {
      setValidationError("Select a PDF file first.");
      return;
    }

    const error = validateFile(file);
    if (error) {
      setValidationError(error);
      return;
    }

    setLoading(true);
    clearResults();
    setValidationError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error ?? "Request failed");
        return;
      }

      setExtractedText(data.text ?? "");
    } catch {
      setErrorMessage("Failed to parse resume. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleExtractStructured() {
    if (!extractedText?.trim()) {
      setStructuredError("Extract resume text first.");
      return;
    }

    setStructuredLoading(true);
    setStructuredError(null);
    setStructuredData(null);
    onStructuredDataChange?.(null);

    try {
      const response = await fetch("/api/extract-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: extractedText }),
      });

      const data = await response.json();

      if (!response.ok) {
        setStructuredError(data.error ?? "Request failed");
        return;
      }

      setStructuredData(data);
      onStructuredDataChange?.(data);
    } catch {
      setStructuredError("Failed to extract structured data.");
    } finally {
      setStructuredLoading(false);
    }
  }

  const showResultsPanel = loading || extractedText !== null;

  return (
    <section
      className={`grid w-full gap-6 ${showResultsPanel ? "lg:grid-cols-2 lg:items-start" : ""}`}
    >
      <div className="flex flex-col gap-5">
        <div>
          <input
            ref={inputRef}
            id="resume-pdf"
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            className="sr-only"
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 transition-all duration-200 ${
              isDragging
                ? "scale-[1.01] border-accent bg-accent-tint shadow-[0_0_0_4px_rgb(79_70_229/0.1)]"
                : "border-border bg-accent-soft/40 hover:border-accent/40 hover:bg-accent-tint/60"
            }`}
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-[var(--shadow-card)] ring-1 ring-border transition-transform duration-200 group-hover:scale-105">
              <UploadIcon />
            </div>
            <p className="mt-5 text-base font-semibold text-foreground">
              Drop your resume here
            </p>
            <p className="mt-1.5 text-sm text-muted">
              or{" "}
              <span className="font-medium text-accent underline-offset-2 group-hover:underline">
                click to browse
              </span>
            </p>
            <div className="mt-4 flex items-center gap-2">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">
                PDF only
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border">
                Max 5 MB
              </span>
            </div>
          </button>

          {validationError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-destructive-tint px-4 py-3 text-sm text-destructive"
            >
              <AlertIcon />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        {file && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-white p-4 shadow-[var(--shadow-card)]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-tint">
              <PdfIcon />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {file.name}
              </p>
              <p className="text-xs text-muted">{formatFileSize(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={handleClearFile}
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-slate-100 hover:text-foreground"
            >
              Remove
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={!file || loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-button)] transition-all hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          {loading ? (
            <>
              <Spinner />
              Analyzing your resume…
            </>
          ) : (
            "Analyze resume"
          )}
        </button>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-destructive-tint px-4 py-3 text-sm text-destructive"
          >
            <AlertIcon />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {showResultsPanel && (
        <div className="flex min-h-[20rem] flex-col overflow-hidden rounded-xl border border-border bg-white shadow-[var(--shadow-card)] lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)]">
          {loading ? (
            <>
              <div className="flex items-center gap-2 border-b border-border bg-accent-tint px-4 py-3">
                <Spinner />
                <p className="text-sm font-semibold text-accent">
                  Extracting text…
                </p>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-3 p-6">
                <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-3/4 animate-pulse rounded bg-slate-100" />
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 border-b border-border bg-success-tint px-4 py-3">
                <svg
                  className="h-4 w-4 text-success"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.5 12.75l6 6 9-13.5"
                  />
                </svg>
                <p className="text-sm font-semibold text-success">
                  Text extracted successfully
                </p>
              </div>
              <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-foreground">
                {extractedText || "No text content found in this PDF."}
              </pre>
              <div className="border-t border-border p-4">
                <button
                  type="button"
                  onClick={handleExtractStructured}
                  disabled={structuredLoading || !extractedText?.trim()}
                  className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {structuredLoading
                    ? "Extracting structured data…"
                    : "Extract structured data"}
                </button>
                {structuredError && (
                  <p className="mt-2 text-sm text-destructive">
                    {structuredError}
                  </p>
                )}
                {structuredData !== null && (
                  <pre className="mt-3 max-h-64 overflow-auto rounded-lg border border-border bg-slate-50 p-3 font-mono text-xs leading-relaxed text-foreground">
                    {JSON.stringify(structuredData, null, 2)}
                  </pre>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
