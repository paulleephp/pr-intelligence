/**
 * PRResults: the loading layer and the change to the results (S6-T2b, D4). The layer is a skeleton
 * with "Analyzing PR" in front. The results appear at once and the layer fades out over them. A
 * timer removes it, because animationend never fires when there is no animation. What a screen
 * reader hears: PRAnalyzer.test.tsx.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render, screen } from "@testing-library/react";
import type { ImageProps } from "next/image";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import githubAvatarLoader from "@/lib/image-loader";
import { LOADING_FADE_MS } from "../_lib/loading";
import { PRResults } from "../PRResults";
import { mixedReport } from "./fixtures";

// Vitest doesn't read next.config.ts, so set the app's image loader here. It only takes full avatar
// URLs: without `unoptimized`, it throws on the printer's path.
vi.mock("next/image", async (importOriginal) => {
  const { default: Image } = await importOriginal<typeof import("next/image")>();
  return { default: (props: ImageProps) => <Image loader={githubAvatarLoader} {...props} /> };
});

const report = mixedReport();
const LOADING = <PRResults report={null} loading />;
const DONE = <PRResults report={report} loading={false} />;
const FAILED = <PRResults report={null} loading={false} />;

const layer = () =>
  screen.queryByText("Analyzing PR")?.closest<HTMLElement>('[aria-hidden="true"]') ?? null;
const results = () => screen.queryByRole("heading", { name: "Test PR" });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("PRResults while loading", () => {
  it("shows the loading layer with the skeleton, and no stale report", () => {
    render(<PRResults report={report} loading />);

    // Two of the skeleton's fixed labels; the rest of it is gray blocks.
    expect(layer()).toHaveTextContent("Files changed");
    expect(layer()).toHaveTextContent("Blast radius");
    expect(results()).not.toBeInTheDocument();
    expect(screen.queryByText("Risk indicators")).not.toBeInTheDocument();
  });

  // An SVG in an <img> doesn't reliably see the reduced-motion setting, so <picture> picks a drawing
  // with no animation.
  it("shows the printing printer, or the still one with reduced motion", () => {
    render(LOADING);
    const image = layer()?.querySelector("picture > img");
    const still = layer()?.querySelector("picture > source");

    expect(image).toHaveAttribute("src", "/images/illustrations/printer-printing.svg");
    expect(image).toHaveAttribute("alt", "");
    expect(still).toHaveAttribute("srcset", "/images/illustrations/printer-still.svg");
    expect(still).toHaveAttribute("media", "(prefers-reduced-motion: reduce)");
  });

  it("has both drawings in public/, and only the printing one moves", () => {
    const file = (name: string) => join(process.cwd(), "public/images/illustrations", name);
    const moves = (name: string) =>
      /animat|@keyframes|<set\b/i.test(readFileSync(file(name), "utf8"));

    expect(existsSync(file("printer-printing.svg"))).toBe(true);
    expect(existsSync(file("printer-still.svg"))).toBe(true);
    expect(moves("printer-printing.svg")).toBe(true);
    expect(moves("printer-still.svg")).toBe(false);
  });
});

describe("PRResults when loading ends", () => {
  it("shows the results at once, and removes the layer after 250 ms", () => {
    const { rerender } = render(LOADING);
    rerender(DONE);

    expect(results()).toBeInTheDocument();
    expect(layer()).toBeInTheDocument();

    wait(249);
    expect(layer()).toBeInTheDocument();

    wait(1);
    expect(layer()).not.toBeInTheDocument();
    expect(results()).toBeInTheDocument();
  });

  // happy-dom has no layout, so the classes stand in for it. Without `absolute inset-0` the results
  // would sit below the layer and jump up when it goes.
  it("fades the layer out over the results, and lets clicks through to them", () => {
    const { rerender } = render(LOADING);
    expect(layer()).not.toHaveClass("absolute");
    expect(layer()).not.toHaveClass("animate-loading-out");

    rerender(DONE);
    expect(layer()).toHaveClass("absolute", "inset-0", "animate-loading-out");
    expect(layer()).toHaveClass("pointer-events-none");
  });

  it("uses the same length for the timer and the CSS fade", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

    expect(/--animate-loading-out:[^;]*?(\d+)ms/.exec(css)?.[1]).toBe(String(LOADING_FADE_MS));
  });

  it("removes the layer without a fade with reduced motion", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) => ({ matches: query === "(prefers-reduced-motion: reduce)" }) as MediaQueryList,
    );
    const { rerender } = render(LOADING);
    rerender(DONE);
    wait(0);

    expect(layer()).not.toBeInTheDocument();
    expect(results()).toBeInTheDocument();
  });

  it("removes the layer at once after an error, when there is no report", () => {
    const { container, rerender } = render(LOADING);
    rerender(FAILED);

    expect(container).toBeEmptyDOMElement();
  });

  it("keeps the layer when loading starts again during the fade", () => {
    const { rerender } = render(LOADING);
    rerender(DONE);
    wait(100);
    rerender(LOADING);
    wait(1000);

    expect(layer()).toBeInTheDocument();
    expect(results()).not.toBeInTheDocument();
  });

  it("gives a second fade its full 250 ms, not cut short by the first one's timer", () => {
    const { rerender } = render(LOADING);
    rerender(DONE);
    wait(100);
    rerender(LOADING);
    wait(50);
    rerender(DONE);

    wait(249);
    expect(layer()).toBeInTheDocument();
    wait(1);
    expect(layer()).not.toBeInTheDocument();
  });

  it("shows no layer for a report that was there from the start", () => {
    render(DONE);

    expect(results()).toBeInTheDocument();
    expect(layer()).not.toBeInTheDocument();
  });
});
