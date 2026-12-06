/**
 * "Files by type" (S6-T16, D11) in the results, and the layout around it. From 1024 px (lg), Risk
 * indicators and Files by type sit side by side, with Changed files at full width below (user,
 * #115). Rows are striped (FILE_TYPE_ROW, odd:bg-inset), in the card and its skeleton. jsdom
 * ignores CSS, so the layout is checked by structure and classes, not pixels.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CARD, FILE_TYPE_ROW } from "../_lib/surfaces";
import { FilesByType } from "../FilesByType";
import { PRResults } from "../PRResults";
import { PRResultsSkeleton } from "../PRResultsSkeleton";
import { buildAnalysis, buildReport, cleanReport, FILES, mixedReport, UNSCANNED } from "./fixtures";

const card = () => screen.queryByRole("heading", { name: "Files by type" })?.closest("section");
const rows = () =>
  within(screen.getByRole("list", { name: "Files by type" })).getAllByRole("listitem");
const cardFor = (heading: string) =>
  screen.getByRole("heading", { name: heading }).closest("section") as HTMLElement;

describe("FilesByType", () => {
  // mixedReport: src/config.ts (+10 −2), src/hash.ts (+4 −4), src/auth/session.ts (+3 −0) are
  // Backend; package.json (+1 −0) is Config; README.md (+2 −1) is Docs.
  it("shows one row per type: label, number of files, lines", () => {
    render(<FilesByType analysis={mixedReport().analysis} />);

    expect(rows().map((row) => row.textContent)).toEqual([
      "Backend3 filesLines: +17 −6",
      "Docs1 fileLines: +2 −1",
      "Config1 fileLines: +1 −0",
    ]);
  });

  it("says 'file' and 'Lines:' to screen readers, and hides both visually", () => {
    render(<FilesByType analysis={mixedReport().analysis} />);
    const [backend, docs] = rows();

    expect(within(backend).getByText("Lines:")).toHaveClass("sr-only");
    expect(within(backend).getByText("files")).toHaveClass("sr-only");
    expect(within(docs).getByText("file")).toHaveClass("sr-only");
  });

  it("stripes its rows with the shared row style", () => {
    render(<FilesByType analysis={mixedReport().analysis} />);

    expect(FILE_TYPE_ROW).toContain("odd:bg-inset");
    for (const row of rows()) {
      expect(row).toHaveClass(...FILE_TYPE_ROW.split(" "));
    }
  });

  it("renders nothing with no changed files", () => {
    const { container, rerender } = render(<FilesByType analysis={buildAnalysis([])} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<FilesByType analysis={buildAnalysis([UNSCANNED.unchanged])} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("FilesByType in the results", () => {
  it("adds up to the 'Changed files (n)' heading, with unchanged and unscanned files", () => {
    const files = [...Object.values(FILES), UNSCANNED.binary, UNSCANNED.unchanged];
    render(<PRResults report={buildReport(files)} loading={false} />);
    const counts = within(card() as HTMLElement)
      .getAllByRole("listitem")
      .map((row) => Number.parseInt(row.children[1].textContent ?? "", 10));

    expect(counts.reduce((a, b) => a + b, 0)).toBe(6);
    expect(screen.getByRole("heading", { name: "Changed files (6)" })).toBeInTheDocument();
  });

  it("shows for a PR with no findings", () => {
    render(<PRResults report={cleanReport()} loading={false} />);

    expect(card()).toBeInTheDocument();
    expect(rows().map((row) => row.textContent)).toEqual(["Docs1 fileLines: +2 −1"]);
  });

  it("has no card for a PR with no changed files", () => {
    render(<PRResults report={buildReport([UNSCANNED.unchanged])} loading={false} />);

    expect(card()).toBeUndefined();
    expect(screen.getByRole("heading", { name: "Risk indicators" })).toBeInTheDocument();
  });
});

describe("results layout from 1024 px", () => {
  it("puts Risk indicators and Files by type in one two-column row, Changed files below", () => {
    render(<PRResults report={mixedReport()} loading={false} />);
    const risk = cardFor("Risk indicators");
    const types = cardFor("Files by type");
    const files = cardFor("Changed files (5)");
    const row = types.parentElement as HTMLElement;

    expect(row).toHaveClass("grid", "grid-cols-1", "lg:grid-cols-2");
    expect(row.children).toHaveLength(2);
    expect(row.firstElementChild).toContainElement(risk);
    expect(row.lastElementChild).toBe(types);
    // Full width: outside the row, and after it.
    expect(row).not.toContainElement(files);
    expect(row.nextElementSibling).toBe(files);
  });

  it("keeps Risk indicators alone in the row when there is no Files by type card", () => {
    render(<PRResults report={buildReport([UNSCANNED.unchanged])} loading={false} />);
    const row = cardFor("Risk indicators").parentElement?.parentElement as HTMLElement;

    expect(row).toHaveClass("lg:grid-cols-2");
    expect(row.children).toHaveLength(1);
  });

  it("gives the skeleton the same layout, with three striped Files by type rows", () => {
    const { container } = render(<PRResultsSkeleton />);
    const typeRows = [...container.querySelectorAll("div")].filter(
      (div) => div.className === FILE_TYPE_ROW,
    );
    const row = typeRows[0].closest(".lg\\:grid-cols-2") as HTMLElement;

    expect(row).toHaveClass("grid", "grid-cols-1");
    expect(row.children).toHaveLength(2);
    expect(row.lastElementChild?.querySelector(`section.${CARD.split(" ")[0]}`)).not.toBeNull();
    expect(typeRows).toHaveLength(3);
    expect(row.lastElementChild).toContainElement(typeRows[0]);
    // The other cell holds the Risk indicators skeleton, not Files by type.
    expect(row.firstElementChild?.querySelector(`.${CSS.escape("odd:bg-inset")}`)).toBeNull();
    // Changed files skeleton (its table) at full width, below the row.
    expect(row.querySelector("table")).toBeNull();
    expect(row.nextElementSibling?.querySelector("table")).not.toBeNull();
  });
});
