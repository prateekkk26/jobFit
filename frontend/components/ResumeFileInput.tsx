"use client";

import { useRef, useState } from "react";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function validateFile(file: File): string | null {
  const isPdf =
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf");

  if (!isPdf) return "Only PDF files are allowed.";
  if (file.size > MAX_FILE_SIZE) return "File must be 5MB or smaller.";
  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type ResumeFileInputProps = {
  file: File | null;
  onFileChange: (file: File | null) => void;
};

export default function ResumeFileInput({
  file,
  onFileChange,
}: ResumeFileInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleSelect(selected: File | null) {
    if (!selected) {
      onFileChange(null);
      setValidationError(null);
      return;
    }

    const error = validateFile(selected);
    setValidationError(error);
    onFileChange(error ? null : selected);
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="sr-only"
        onChange={(event) => handleSelect(event.target.files?.[0] ?? null)}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          handleSelect(event.dataTransfer.files?.[0] ?? null);
        }}
        className={`focus-ring flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 transition-all ${
          isDragging
            ? "border-primary bg-primary-tint"
            : "border-border bg-primary-tint/30 hover:border-primary/40"
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm">
          <svg
            className="h-6 w-6 text-primary"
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
        </div>
        <p className="mt-4 text-sm font-semibold text-ink">
          Drop your resume PDF here
        </p>
        <p className="mt-1 text-sm text-muted">or click to browse · max 5 MB</p>
      </button>

      {validationError && (
        <p className="mt-2 text-sm text-destructive">{validationError}</p>
      )}

      {file && (
        <div className="mt-3 flex items-center justify-between rounded-lg border border-border bg-white px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{file.name}</p>
            <p className="text-xs text-muted">{formatFileSize(file.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              handleSelect(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="focus-ring rounded-md px-2 py-1 text-xs text-muted hover:text-ink"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
