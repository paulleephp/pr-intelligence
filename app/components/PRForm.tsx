"use client";

import type { FormEvent } from "react";
import type { PRFormProps } from "@/types/ui/components";
import { SpinnerIcon } from "./icons";

export function PRForm({ url, setUrl, loading, error, onAnalyze }: PRFormProps) {
  const trimmedUrl = url.trim();
  const isDisabled = !trimmedUrl || loading;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isDisabled) return;
    onAnalyze(trimmedUrl);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="relative">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/owner/repo/pull/123"
          aria-label="GitHub pull request URL"
          aria-invalid={Boolean(error)}
          className={`w-full rounded-control border-2 bg-card px-4 py-3 text-lg placeholder-faint transition-colors focus:border-focus focus:outline-3 focus:outline-focus focus:outline-offset-1 min-[641px]:pr-40 ${
            error ? "border-sev-critical-mark" : "border-input-border"
          }`}
          disabled={loading}
        />
        <button
          type="submit"
          disabled={isDisabled}
          className={`mt-3 w-full rounded-control p-3 font-medium text-base leading-[normal] transition-colors min-[641px]:absolute min-[641px]:top-1/2 min-[641px]:right-2 min-[641px]:mt-0 min-[641px]:w-auto min-[641px]:-translate-y-1/2 min-[641px]:px-6 min-[641px]:py-2 ${
            isDisabled
              ? "cursor-not-allowed bg-border text-secondary"
              : "bg-cta text-cta-text hover:bg-cta-hover"
          }`}
        >
          {loading ? (
            <>
              <SpinnerIcon className="mr-2 -ml-1 inline h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            "Analyze PR"
          )}
        </button>
      </div>
      {error && (
        <p role="alert" className="pl-1 text-sev-critical">
          {error}
        </p>
      )}
    </form>
  );
}
