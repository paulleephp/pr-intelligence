/**
 * ChangedFilesTable at 640 px and below (P13b, #54; design D1c, #51): a native list, one <li> per
 * changed file in the table's order, with visually hidden labels for status, lines and severity.
 * No file type (S6-T16, D11): the table and "Files by type" show it. Also the path markup of both
 * layouts. jsdom ignores CSS, so the table and the list are
 * both in the DOM; the table itself is tested in ChangedFilesTable.test.tsx.
 */
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NOT_SCANNED_HINT } from "../_lib/file-display";
import { ChangedFilesTable } from "../ChangedFilesTable";
import { buildAnalysis, FILES, mixedReport, UNSCANNED } from "./fixtures";

const LABELS = ["Status:", "Lines:", "Severity:"];

const list = () => screen.getByRole("list", { name: "Changed files" });
const items = () => within(list()).getAllByRole("listitem");
/** The path line of a list item. */
const pathOf = (item: HTMLElement) => item.querySelector("p")?.textContent;
const itemFor = (path: string) => items().find((item) => pathOf(item) === path) as HTMLElement;
/** Each labelled field of a list item, label included, e.g. "Status: modified". */
const fields = (item: HTMLElement) =>
  LABELS.map((label) => within(item).getByText(label).parentElement?.textContent);

/** The desktop table's body cells, to compare the two layouts. */
const tableRows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((c) => c.textContent),
    );

describe("ChangedFilesTable - phone list", () => {
  it("lists each changed file once, in the table's order", () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />);

    expect(items().map(pathOf)).toEqual([
      "src/config.ts",
      "src/hash.ts",
      "src/auth/session.ts",
      "package.json",
      "README.md",
    ]);
    expect(items().map(pathOf)).toEqual(tableRows().map(([path]) => path));
  });

  it("labels the status, lines and severity of each file", () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />);

    expect(fields(itemFor("src/config.ts"))).toEqual([
      "Status: modified",
      "Lines: +10 −2",
      "Severity: Critical",
    ]);
    expect(fields(itemFor("README.md"))).toEqual([
      "Status: added",
      "Lines: +2 −1",
      "Severity: None",
    ]);
  });

  it("shows the same status, lines and severity as the table for every file", () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />);

    expect(items().map(fields)).toEqual(
      tableRows().map(([, , status, lines, severity]) => [
        `Status: ${status}`,
        `Lines: ${lines}`,
        `Severity: ${severity}`,
      ]),
    );
  });

  // S6-T16 (D11): the type stays in the table only.
  it("leaves the file type out of the list", () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />);

    expect(within(list()).queryByText(/Type:/)).toBeNull();
    expect(within(itemFor("src/config.ts")).queryByText("Backend")).toBeNull();
    expect(within(itemFor("README.md")).queryByText("Docs")).toBeNull();
  });

  it("hides the labels visually but keeps them for screen readers (sr-only)", () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />);

    for (const item of items()) {
      for (const label of LABELS) {
        expect(within(item).getByText(label)).toHaveClass("sr-only");
      }
    }
  });

  // jsdom ignores CSS, so this checks the Tailwind classes that show one layout at a time.
  it("shows the table above 640 px and the list at 640 px and below", () => {
    render(<ChangedFilesTable analysis={mixedReport().analysis} />);

    expect(screen.getByRole("table").parentElement).toHaveClass("hidden", "min-[641px]:block");
    expect(list()).toHaveClass("min-[641px]:hidden");
  });

  it("leaves unchanged files out of the list", () => {
    render(<ChangedFilesTable analysis={buildAnalysis([FILES.high, UNSCANNED.unchanged])} />);

    expect(items().map(pathOf)).toEqual(["src/hash.ts"]);
  });

  describe("unscanned files", () => {
    it("shows 'Not scanned' with the reason as a tooltip", () => {
      render(<ChangedFilesTable analysis={buildAnalysis([UNSCANNED.binary, FILES.clean])} />);
      const item = itemFor(UNSCANNED.binary.filename);

      expect(fields(item).at(-1)).toBe("Severity: Not scanned");
      expect(within(item).getByText("Not scanned")).toHaveAttribute("title", "Binary file");
    });

    it("shows the severity of a path finding with the 'not scanned' hint", () => {
      render(
        <ChangedFilesTable analysis={buildAnalysis([UNSCANNED.deletedMigration, FILES.clean])} />,
      );
      const item = itemFor("db/migrations/001_init.sql");

      expect(fields(item).at(-1)).toContain("Severity: High");
      expect(within(item).getByText(NOT_SCANNED_HINT)).toHaveAttribute(
        "title",
        "No diff available",
      );
    });
  });
});

describe("ChangedFilesTable - long paths (D1c)", () => {
  // The CSS in app/globals.css (td.file) cuts the folder, never the file name. It needs the folder
  // and "/name" in separate spans, and --n set to the length of "/name".
  it("splits the table's File cell into the folder and /name, with --n", () => {
    render(<ChangedFilesTable analysis={buildAnalysis([FILES.medium])} />);
    const cell = screen.getByTitle("src/auth/session.ts");

    expect(cell).toHaveClass("file");
    expect(cell.querySelector(".dir")?.textContent).toBe("src/auth");
    expect(cell.querySelector(".name")?.textContent).toBe("/session.ts");
    expect(cell.style.getPropertyValue("--n")).toBe("11");
  });

  it("gives a root file only the name span, with no --n", () => {
    render(<ChangedFilesTable analysis={buildAnalysis([FILES.low])} />);
    const cell = screen.getByTitle("package.json");

    expect(cell.querySelector(".dir")).toBeNull();
    expect(cell.querySelector(".name")?.textContent).toBe("package.json");
    expect(cell.style.getPropertyValue("--n")).toBe("");
  });

  // Regression (#49): <wbr> in the table cell let desktop paths wrap. Only the list may break.
  it("lets a list path break after each / and keeps the table path on one line", () => {
    render(<ChangedFilesTable analysis={buildAnalysis([FILES.medium])} />);

    expect(itemFor("src/auth/session.ts").querySelector("p")?.innerHTML).toBe(
      "src/<wbr>auth/<wbr>session.ts",
    );
    expect(screen.getByTitle("src/auth/session.ts").querySelector("wbr")).toBeNull();
  });
});
