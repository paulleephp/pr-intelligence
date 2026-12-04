/**
 * The cartoon machines on the landing page (S6-T9, D6): decorative, below the form, and only there
 * while there's no report to show. Phones show only the printer, which is CSS and isn't checked here.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockPRMetadataSuccess } from "@/app/__tests__/fixtures";
import type { PRMetadata } from "@/types/pr/metdata";
import type { ApiResult } from "@/types/ui/api";
import { PRAnalyzer } from "../PRAnalyzer";
import { buildAnalysis, FILES } from "./fixtures";

const { mockFetchPrMetadata, mockFetchPrAnalysis } = vi.hoisted(() => ({
  mockFetchPrMetadata: vi.fn(),
  mockFetchPrAnalysis: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  fetchPrMetadata: mockFetchPrMetadata,
  fetchPrAnalysis: mockFetchPrAnalysis,
}));

const FOLDER = "/images/illustrations/";
const MACHINES = ["mainframe", "tape-drive", "line-printer", "card-punch", "terminal"].map(
  (name) => `${FOLDER}${name}.svg`,
);

/** Every illustration but the printer of the loading state, which is in the same folder. */
const machines = () =>
  [...document.querySelectorAll("img")].filter((img) => {
    const src = img.getAttribute("src") ?? "";
    return src.includes("illustrations") && !src.includes("printer-printing");
  });
const sources = () => machines().map((img) => img.getAttribute("src"));

/** Submits a PR whose metadata request waits until the returned function gives its result. */
const submit = () => {
  let resolve!: (result: ApiResult<PRMetadata>) => void;
  mockFetchPrMetadata.mockReturnValue(
    new Promise<ApiResult<PRMetadata>>((r) => {
      resolve = r;
    }),
  );
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "https://github.com/owner/repo/pull/123" } });
  fireEvent.submit(input.closest("form") as HTMLFormElement);
  return (result: ApiResult<PRMetadata>) => act(async () => resolve(result));
};

beforeEach(() => {
  mockFetchPrAnalysis.mockResolvedValue({
    ok: true,
    error: null,
    data: buildAnalysis([FILES.high]),
  });
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("landing page machines", () => {
  it("shows the five machines in order, hidden from screen readers", () => {
    render(<PRAnalyzer />);

    expect(sources()).toEqual(MACHINES);
    for (const img of machines()) {
      expect(img).toHaveAttribute("alt", "");
    }
  });

  it("uses files that exist, and reserves their space before they load", () => {
    render(<PRAnalyzer />);

    expect(MACHINES.filter((src) => !existsSync(join(process.cwd(), "public", src)))).toEqual([]);
    for (const img of machines()) {
      expect(Number(img.getAttribute("width"))).toBeGreaterThan(0);
      expect(Number(img.getAttribute("height"))).toBeGreaterThan(0);
    }
  });

  it("hides them while loading and on the results", async () => {
    render(<PRAnalyzer />);

    const finish = submit();
    expect(sources()).toEqual([]);

    await finish({ ok: true, error: null, data: mockPRMetadataSuccess });
    expect(screen.getByRole("heading", { name: "Test PR" })).toBeInTheDocument();
    expect(sources()).toEqual([]);
  });

  it("shows them again after an error", async () => {
    render(<PRAnalyzer />);

    const finish = submit();
    expect(sources()).toEqual([]);

    await finish({ ok: false, error: "PR not found", data: null });
    expect(screen.getByRole("alert")).toHaveTextContent("PR not found");
    expect(sources()).toEqual(MACHINES);
  });
});
