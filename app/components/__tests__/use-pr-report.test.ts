import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockPRMetadataSuccess } from "@/app/__tests__/fixtures";
import type { PRAnalysisResponse } from "@/lib/types/pr/metadata";
import type { PRMetadata } from "@/types/pr/metdata";
import type { ApiResult } from "@/types/ui/api";
import { usePRReport } from "../_lib/use-pr-report";
import { buildAnalysis, FILES } from "./fixtures";

const { mockFetchPrMetadata, mockFetchPrAnalysis } = vi.hoisted(() => ({
  mockFetchPrMetadata: vi.fn(),
  mockFetchPrAnalysis: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  fetchPrMetadata: mockFetchPrMetadata,
  fetchPrAnalysis: mockFetchPrAnalysis,
}));

const PR_URL = "https://github.com/owner/repo/pull/123";
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, error: null, data });
const fail = <T>(error: string): ApiResult<T> => ({ ok: false, error, data: null });
const analysis = buildAnalysis([FILES.medium]);

/** A promise the test resolves by hand, to observe in-flight state. */
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("usePRReport", () => {
  it("starts idle", () => {
    const { result } = renderHook(() => usePRReport());

    expect(result.current).toMatchObject({
      report: null,
      loading: false,
      paused: false,
      error: null,
    });
  });

  it("requests metadata and analysis in parallel with the same URL and a shared signal", async () => {
    mockFetchPrMetadata.mockResolvedValue(ok(mockPRMetadataSuccess));
    mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
    const { result } = renderHook(() => usePRReport());

    await act(() => result.current.analyze(PR_URL));

    expect(mockFetchPrMetadata).toHaveBeenCalledWith(PR_URL, { signal: expect.any(AbortSignal) });
    expect(mockFetchPrAnalysis).toHaveBeenCalledWith(PR_URL, { signal: expect.any(AbortSignal) });
    expect(mockFetchPrMetadata.mock.calls[0][1].signal).toBe(
      mockFetchPrAnalysis.mock.calls[0][1].signal,
    );
  });

  it("is loading while requests are in flight, then exposes the combined report", async () => {
    const metadata = deferred<ApiResult<PRMetadata>>();
    mockFetchPrMetadata.mockReturnValue(metadata.promise);
    mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
    const { result } = renderHook(() => usePRReport());

    act(() => {
      void result.current.analyze(PR_URL);
    });
    expect(result.current.loading).toBe(true);

    await act(async () => metadata.resolve(ok(mockPRMetadataSuccess)));

    expect(result.current).toMatchObject({
      loading: false,
      error: null,
      report: { metadata: mockPRMetadataSuccess, analysis },
    });
  });

  it.each([
    ["metadata", fail<PRMetadata>("PR not found"), ok(analysis), "PR not found"],
    [
      "analysis",
      ok(mockPRMetadataSuccess),
      fail<PRAnalysisResponse>("Rate limited"),
      "Rate limited",
    ],
  ])("surfaces the error when the %s request fails", async (_, meta, anal, message) => {
    mockFetchPrMetadata.mockResolvedValue(meta);
    mockFetchPrAnalysis.mockResolvedValue(anal);
    const { result } = renderHook(() => usePRReport());

    await act(() => result.current.analyze(PR_URL));

    expect(result.current).toMatchObject({ report: null, loading: false, error: message });
  });

  it("prefers the metadata error when both requests fail", async () => {
    mockFetchPrMetadata.mockResolvedValue(fail("metadata failed"));
    mockFetchPrAnalysis.mockResolvedValue(fail("analysis failed"));
    const { result } = renderHook(() => usePRReport());

    await act(() => result.current.analyze(PR_URL));

    expect(result.current.error).toBe("metadata failed");
  });

  it("falls back to a generic message when a request returns no data and no error", async () => {
    mockFetchPrMetadata.mockResolvedValue({ ok: false, error: null, data: null });
    mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
    const { result } = renderHook(() => usePRReport());

    await act(() => result.current.analyze(PR_URL));

    expect(result.current.error).toBe("Failed to analyze PR. Please check the GitHub URL.");
  });

  it("clears the previous report and error when a new analysis starts", async () => {
    mockFetchPrMetadata.mockResolvedValueOnce(fail("first failed"));
    mockFetchPrAnalysis.mockResolvedValueOnce(ok(analysis));
    const { result } = renderHook(() => usePRReport());
    await act(() => result.current.analyze(PR_URL));
    expect(result.current.error).toBe("first failed");
    wait(3000);

    const pending = deferred<ApiResult<PRMetadata>>();
    mockFetchPrMetadata.mockReturnValueOnce(pending.promise);
    mockFetchPrAnalysis.mockResolvedValueOnce(ok(analysis));
    act(() => {
      void result.current.analyze(PR_URL);
    });

    expect(result.current).toMatchObject({ report: null, loading: true, error: null });
    await act(async () => pending.resolve(ok(mockPRMetadataSuccess)));
  });

  it("aborts an in-flight request on unmount", async () => {
    const pending = deferred<ApiResult<PRMetadata>>();
    mockFetchPrMetadata.mockReturnValue(pending.promise);
    mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
    const { result, unmount } = renderHook(() => usePRReport());

    act(() => {
      void result.current.analyze(PR_URL);
    });
    const signal: AbortSignal = mockFetchPrMetadata.mock.calls[0][1].signal;
    unmount();

    expect(signal.aborted).toBe(true);
    await act(async () => pending.resolve(ok(mockPRMetadataSuccess)));
  });

  it("keeps a stable analyze function across renders", async () => {
    mockFetchPrMetadata.mockResolvedValue(ok(mockPRMetadataSuccess));
    mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
    const { result } = renderHook(() => usePRReport());
    const firstAnalyze = result.current.analyze;

    await act(() => result.current.analyze(PR_URL));
    expect(result.current.report).not.toBeNull();

    expect(result.current.analyze).toBe(firstAnalyze);
  });

  // S6-T8 (user, 2026-12-04): "Do not let the user hammer the button to submit PR."
  describe("repeated submits", () => {
    const requests = () => [
      mockFetchPrMetadata.mock.calls.length,
      mockFetchPrAnalysis.mock.calls.length,
    ];

    // In one act, so React hasn't rendered the disabled button yet.
    it("sends one request to each endpoint for ten submits at once, and keeps the first", async () => {
      const metadata = deferred<ApiResult<PRMetadata>>();
      mockFetchPrMetadata.mockReturnValue(metadata.promise);
      mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
      const { result } = renderHook(() => usePRReport());

      act(() => {
        for (let i = 1; i <= 10; i++) void result.current.analyze(`${PR_URL}${i}`);
      });
      wait(10_000); // a slow request: the pause starts only after it
      await act(() => result.current.analyze(PR_URL));

      expect(requests()).toEqual([1, 1]);
      expect(mockFetchPrMetadata.mock.calls[0][0]).toBe(`${PR_URL}1`);
      expect(mockFetchPrMetadata.mock.calls[0][1].signal.aborted).toBe(false);

      await act(async () => metadata.resolve(ok(mockPRMetadataSuccess)));
      expect(result.current.report).not.toBeNull();
    });

    it.each([
      ["a result", ok(mockPRMetadataSuccess)],
      ["an error", fail<PRMetadata>("PR not found")],
    ])("ignores submits for 3 seconds after %s, which stays", async (_, metadata) => {
      mockFetchPrMetadata.mockResolvedValue(metadata);
      mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
      const { result } = renderHook(() => usePRReport());
      await act(() => result.current.analyze(PR_URL));
      const { report, error } = result.current;
      expect(result.current.paused).toBe(true);

      wait(2999);
      await act(() => result.current.analyze(PR_URL));
      expect(requests()).toEqual([1, 1]);
      expect(result.current).toMatchObject({ report, error, loading: false, paused: true });

      wait(1);
      expect(result.current).toMatchObject({ report, error, loading: false, paused: false });

      await act(() => result.current.analyze(PR_URL));
      expect(requests()).toEqual([2, 2]);
      expect(result.current.paused).toBe(true);
    });

    it("clears the timer on unmount during the pause", async () => {
      mockFetchPrMetadata.mockResolvedValue(ok(mockPRMetadataSuccess));
      mockFetchPrAnalysis.mockResolvedValue(ok(analysis));
      const { result, unmount } = renderHook(() => usePRReport());
      await act(() => result.current.analyze(PR_URL));
      expect(vi.getTimerCount()).toBe(1);

      unmount();

      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
