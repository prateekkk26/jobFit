"use client";

import { useState } from "react";
import { validateApiKey } from "@/lib/api/validateApiKey";

type ApiKeyGateProps = {
  apiKey: string;
  isValidated: boolean;
  onApiKeyChange: (key: string) => void;
  onValidated: () => void;
  onClearValidation: () => void;
};

export default function ApiKeyGate({
  apiKey,
  isValidated,
  onApiKeyChange,
  onValidated,
  onClearValidation,
}: ApiKeyGateProps) {
  const [expanded, setExpanded] = useState(false);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleValidate() {
    if (!draftKey.trim()) {
      setError("Enter your Anthropic API key.");
      return;
    }

    setValidating(true);
    setError(null);

    try {
      await validateApiKey(draftKey.trim());
      onApiKeyChange(draftKey.trim());
      onValidated();
      setExpanded(false);
    } catch (err) {
      onClearValidation();
      setError(err instanceof Error ? err.message : "Validation failed.");
    } finally {
      setValidating(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setExpanded((open) => !open);
          setDraftKey(apiKey);
          setError(null);
        }}
        className="focus-ring rounded-full border border-border bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-sm transition-colors hover:bg-primary-tint/30"
      >
        {isValidated ? (
          <span className="text-primary">✓ Key is valid</span>
        ) : (
          "Connect your Anthropic API key"
        )}
      </button>

      {expanded && (
        <div className="absolute right-0 top-full z-20 mt-2 w-80 rounded-xl border border-border bg-white p-4 shadow-[var(--shadow-card-lg)]">
          <label htmlFor="api-key-input" className="text-sm font-medium text-ink">
            Anthropic API key
          </label>
          <input
            id="api-key-input"
            type="password"
            value={draftKey}
            onChange={(event) => setDraftKey(event.target.value)}
            placeholder="sk-ant-..."
            className="focus-ring mt-2 w-full rounded-lg border border-border px-3 py-2 text-sm text-ink"
          />
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Your key is stored only in your browser for this session and is
            never saved on our servers.
          </p>
          {error && (
            <p className="mt-2 text-xs text-destructive">{error}</p>
          )}
          <button
            type="button"
            onClick={handleValidate}
            disabled={validating}
            className="focus-ring mt-3 w-full rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {validating ? "Validating…" : "Validate key"}
          </button>
        </div>
      )}
    </div>
  );
}
