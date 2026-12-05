/**
 * Components the landing page's sample shares with the results (S6-T11): FileSeverityBars, split
 * out of PRDashboard with the same markup, and the optional SeverityBar legendGap and StatTile
 * inline props, whose defaults keep the results page as it was.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SEVERITY_ORDER } from "../_lib/severity";
import { PRDashboard } from "../PRDashboard";
import { StatTile } from "../report/StatTile";
import { FileSeverityBars } from "../severity/FileSeverityBars";
import { SeverityBar } from "../severity/SeverityBar";
import { mixedReport } from "./fixtures";

const COUNTS = { critical: 1, high: 2, medium: 0, low: 1, none: 4 };

describe("FileSeverityBars", () => {
  it("shows one row per level, Critical to None, with its count", () => {
    render(<FileSeverityBars counts={COUNTS} />);
    const rows = screen.getAllByRole("listitem");

    expect(rows.map((row) => row.firstElementChild?.textContent)).toEqual([
      "Critical",
      "High",
      "Medium",
      "Low",
      "None",
    ]);
    expect(rows.map((row) => row.lastElementChild?.textContent)).toEqual(["1", "2", "0", "1", "4"]);
  });

  it("makes each bar its share of the largest level", () => {
    render(<FileSeverityBars counts={COUNTS} />);
    const widths = screen
      .getAllByRole("listitem")
      .map((row) => (row.querySelector("[style]") as HTMLElement).style.width);

    expect(widths).toEqual(["25%", "50%", "0%", "25%", "100%"]);
  });

  it("draws empty bars, not NaN, when every count is 0", () => {
    render(<FileSeverityBars counts={{}} />);
    const widths = screen
      .getAllByRole("listitem")
      .map((row) => (row.querySelector("[style]") as HTMLElement).style.width);

    expect(widths).toEqual(["0%", "0%", "0%", "0%", "0%"]);
  });

  // mixedReport: one file at each level and one clean file.
  it("renders exactly the rows PRDashboard shows under Files by severity", () => {
    const { container } = render(<PRDashboard analysis={mixedReport().analysis} />);
    const dashboardList = screen.getByRole("heading", { name: "Files by severity" })
      .nextElementSibling as HTMLElement;
    const html = dashboardList.outerHTML;
    container.remove();

    const { container: bars } = render(
      <FileSeverityBars counts={{ critical: 1, high: 1, medium: 1, low: 1, none: 1 }} />,
    );
    expect(bars.innerHTML).toBe(html);
  });
});

describe("SeverityBar legendGap", () => {
  const legend = () =>
    screen.getByRole("img", { name: "4 findings" }).nextElementSibling as HTMLElement;

  it("keeps the results page's 20 px gap by default", () => {
    render(<SeverityBar counts={COUNTS} order={SEVERITY_ORDER} ariaLabel="4 findings" />);

    expect(legend()).toHaveClass("flex", "flex-wrap", "gap-y-2", "gap-x-5");
  });

  it("uses the gap it is given instead (the sample's 14 px)", () => {
    render(
      <SeverityBar
        counts={COUNTS}
        order={SEVERITY_ORDER}
        ariaLabel="4 findings"
        legendGap="gap-x-3.5"
      />,
    );

    expect(legend()).toHaveClass("gap-x-3.5");
    expect(legend()).not.toHaveClass("gap-x-5");
  });
});

describe("StatTile inline", () => {
  const tile = () => screen.getByText("Files changed").parentElement as HTMLElement;
  const value = () => within(tile()).getByText("3");

  it("keeps the stacked tile by default", () => {
    render(<StatTile label="Files changed" value={3} />);

    expect(tile()).toHaveClass("p-4");
    expect(tile()).not.toHaveClass("flex");
    expect(value()).toHaveClass("mt-1", "text-2xl");
    expect(value()).not.toHaveClass("text-lg");
  });

  it("puts label and value on one line on phones, stacked from 641 px", () => {
    render(<StatTile label="Files changed" value={3} inline />);

    expect(tile()).toHaveClass("flex", "justify-between", "min-[641px]:block", "min-[641px]:p-4");
    expect(value()).toHaveClass("text-lg", "min-[641px]:mt-1", "min-[641px]:text-2xl");
  });
});
