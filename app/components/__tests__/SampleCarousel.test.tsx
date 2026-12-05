/**
 * "Sample analysis" on the landing page (S6-T11, D9): three made-up results in a row the visitor
 * moves with three dots. No timer moves it. jsdom has no layout or scrolling, so scrollTo is a mock
 * and the cards' offsets are set by hand; swiping is a scroll event plus the 120 ms settle timer.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SampleCarousel } from "../landing/SampleCarousel";
import { SAMPLES } from "../landing/samples";

const NAMES = [
  "Sample 1 of 3: High risk",
  "Sample 2 of 3: Critical risk",
  "Sample 3 of 3: No risks",
];
const CARD_STEP = 500;

const scrollTo = vi.fn();
// The cards' list has no name of its own; the charts inside have lists too.
const list = () => document.querySelector("ul.sample-list") as HTMLUListElement;
const cards = () => [...list().children] as HTMLElement[];
const dots = () => NAMES.map((name) => screen.getByRole("button", { name }));
const currentDot = () => dots().findIndex((dot) => dot.getAttribute("aria-current") === "true");
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

const renderCarousel = () => {
  render(<SampleCarousel />);
  cards().forEach((card, i) => {
    Object.defineProperty(card, "offsetLeft", { value: 20 + i * CARD_STEP });
  });
};

const swipeTo = (left: number) => {
  list().scrollLeft = left;
  fireEvent.scroll(list());
};

beforeEach(() => {
  vi.useFakeTimers();
  Element.prototype.scrollTo = scrollTo;
});

afterEach(() => {
  vi.useRealTimers();
  scrollTo.mockReset();
});

describe("SampleCarousel", () => {
  it("is labelled as a sample, with all three cards in one list", () => {
    renderCarousel();

    expect(screen.getByRole("heading", { level: 2, name: "Sample analysis" })).toBeInTheDocument();
    expect(screen.getByText("Example data, not a real pull request.")).toBeInTheDocument();
    expect(
      cards().map((card) => within(card).getByRole("heading", { level: 3 }).textContent),
    ).toEqual(SAMPLES.map((s) => s.title));
  });

  it("names each dot for screen readers and marks the open one", () => {
    renderCarousel();

    expect(dots()).toHaveLength(3);
    expect(currentDot()).toBe(0);
    expect(dots()[1]).toHaveAttribute("aria-current", "false");
  });

  it("moves to the sample of the dot that was clicked", () => {
    renderCarousel();

    fireEvent.click(dots()[2]);
    expect(currentDot()).toBe(2);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 2 * CARD_STEP });

    fireEvent.click(dots()[0]);
    expect(currentDot()).toBe(0);
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 0 });
  });

  it("follows a swipe once scrolling settles (120 ms)", () => {
    renderCarousel();

    swipeTo(CARD_STEP - 40);
    wait(119);
    expect(currentDot()).toBe(0);
    wait(1);
    expect(currentDot()).toBe(1);
  });

  it("restarts the wait on each scroll event, and stops at the last card", () => {
    renderCarousel();

    swipeTo(300);
    wait(100);
    swipeTo(5 * CARD_STEP);
    wait(100);
    expect(currentDot()).toBe(0);
    wait(20);
    expect(currentDot()).toBe(2);
  });

  it("never moves on its own", () => {
    renderCarousel();

    wait(5 * 60_000);
    expect(currentDot()).toBe(0);
    expect(scrollTo).not.toHaveBeenCalled();
    // An auto-advance could also set scrollLeft directly, with no scrollTo or scroll event.
    expect(list().scrollLeft).toBe(0);
  });

  it("keeps the dots hidden in the static HTML, until the script runs", () => {
    const html = document.createElement("div");
    html.innerHTML = renderToString(<SampleCarousel />);
    const dotRow = html.querySelector("button")?.parentElement;

    expect(html.querySelectorAll("button")).toHaveLength(3);
    expect(dotRow).toHaveAttribute("hidden");

    renderCarousel();
    expect(dots()[0].parentElement).not.toHaveAttribute("hidden");
  });

  it("puts 'Overall risk' and its badge at the right on phones too (self-end)", () => {
    renderCarousel();

    for (const card of cards()) {
      const head = within(card).getByText("Overall risk").parentElement;
      expect(head).toHaveClass("self-end", "min-[641px]:self-start");
    }
  });

  it("shows each sample's overall risk", () => {
    renderCarousel();
    const risk = (card: HTMLElement) =>
      within(card).getByText("Overall risk").nextElementSibling?.textContent;

    expect(cards().map(risk)).toEqual(["High", "Critical", "No risks"]);
  });

  it("shows the charts' counts from the data, and tiles for the no-findings sample", () => {
    renderCarousel();
    const [high, , none] = cards();
    const fileBars = within(high).getByText("Files by severity").nextElementSibling as HTMLElement;
    const barCounts = within(fileBars)
      .getAllByRole("listitem")
      .map((row) => Number(row.lastElementChild?.textContent));

    expect(barCounts).toEqual([0, 1, 3, 1, 3]);
    expect(within(high).getByRole("img", { name: "5 findings by severity" })).toBeInTheDocument();
    expect(within(none).queryByText("Files by severity")).not.toBeInTheDocument();
    expect(within(none).getByText("Files changed").nextElementSibling).toHaveTextContent("3");
    expect(within(none).getByText("Lines changed").nextElementSibling).toHaveTextContent("7");
    expect(within(none).getByText("Risk findings").nextElementSibling).toHaveTextContent("0");
  });
});
