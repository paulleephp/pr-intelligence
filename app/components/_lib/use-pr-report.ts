import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPrAnalysis, fetchPrMetadata } from "@/lib/api";
import type { PRReportState } from "@/types/ui/report";
import { SUBMIT_PAUSE_MS } from "./loading";

const FALLBACK_ERROR = "Failed to analyze PR. Please check the GitHub URL.";

const INITIAL_STATE: PRReportState = { report: null, loading: false, paused: false, error: null };

export function usePRReport() {
  const [state, setState] = useState<PRReportState>(INITIAL_STATE);
  const controllerRef = useRef<AbortController | null>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // True from a submit until the pause after it ends. A ref, because a second submit can
  // come before React has rendered the disabled button.
  const blockedRef = useRef(false);

  // Also runs when Next.js hides the page instead of removing it (cacheComponents). The
  // state survives that, so it's reset here, or the button would stay disabled.
  useEffect(
    () => () => {
      controllerRef.current?.abort();
      clearTimeout(pauseTimerRef.current);
      blockedRef.current = false;
      setState((current) => ({ ...current, loading: false, paused: false }));
    },
    [],
  );

  const analyze = useCallback(async (url: string) => {
    if (blockedRef.current) return;
    blockedRef.current = true;
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ report: null, loading: true, paused: false, error: null });

    const options = { signal: controller.signal };
    const [metadataResult, analysisResult] = await Promise.all([
      fetchPrMetadata(url, options),
      fetchPrAnalysis(url, options),
    ]);

    if (controller.signal.aborted) return;

    pauseTimerRef.current = setTimeout(() => {
      blockedRef.current = false;
      setState((current) => ({ ...current, paused: false }));
    }, SUBMIT_PAUSE_MS);

    if (!metadataResult.data || !analysisResult.data) {
      const error = metadataResult.error ?? analysisResult.error ?? FALLBACK_ERROR;
      setState({ report: null, loading: false, paused: true, error });
      return;
    }

    const report = { metadata: metadataResult.data, analysis: analysisResult.data };
    setState({ report, loading: false, paused: true, error: null });
  }, []);

  return { ...state, analyze };
}
