/**
 * Badge colors (S6-T1, D5). Colors are theme tokens in app/globals.css (the values of
 * design/tokens.css), used as classes such as text-sev-high. Tailwind silently drops a class
 * that names no token, so the style maps are checked against globals.css. Level badges have no
 * severity color: BlastRadius.levels.test.tsx.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NOT_SCANNED_BADGE, PR_STATE_STYLES, STATUS_STYLES } from "../_lib/file-display";
import { SEVERITY_STYLES } from "../_lib/severity";
import { ChangedFilesTable } from "../ChangedFilesTable";
import { SeverityBadge } from "../severity/SeverityBadge";
import { buildAnalysis, FILES } from "./fixtures";

/** The value of each `--color-<name>` theme token in app/globals.css, by name. */
const COLORS = new Map(
  [
    ...readFileSync(join(process.cwd(), "app/globals.css"), "utf8").matchAll(
      /--color-([\w-]+):\s*([^;]+);/g,
    ),
  ].map(([, name, value]) => [name, value.trim().toLowerCase()]),
);

/** Tailwind's own classes in the maps, which need no token. */
const BUILT_IN = new Set(["bg-transparent", "border-dashed"]);

/** The token a text, background or border class names: sev-high for text-sev-high. */
const tokenOf = (cls: string) => /^(?:text|bg|border)-(.+)$/.exec(cls)?.[1];

/** The token values of the colors an element and its children use. */
const colorsOf = (el: Element) =>
  [el, ...el.querySelectorAll("*")].flatMap((node) =>
    [...node.classList].flatMap((cls) => COLORS.get(tokenOf(cls) ?? "") ?? []),
  );

describe("badge colors", () => {
  it("names a theme token in every color class of the style maps", () => {
    const classes = [
      ...Object.values(SEVERITY_STYLES).flatMap((s) => [s.badge, s.badgeDot, s.dot, s.bar, s.text]),
      ...Object.values(STATUS_STYLES),
      ...Object.values(PR_STATE_STYLES).map((s) => s.text),
      NOT_SCANNED_BADGE,
    ].flatMap((style) => style.split(" "));

    expect(classes.filter((cls) => !BUILT_IN.has(cls) && !COLORS.has(tokenOf(cls) ?? ""))).toEqual(
      [],
    );
  });

  // D5 (design/components.css): critical is the only solid badge; high, medium and low have a
  // tint and none is an outline. On the solid badge the dot takes the text color, or it wouldn't
  // show.
  it.each([
    ["critical", "bg-sev-critical-badge", "bg-sev-critical-badge-text"],
    ["high", "bg-sev-high-fill", "bg-sev-high-mark"],
    ["medium", "bg-sev-medium-fill", "bg-sev-medium-mark"],
    ["low", "bg-sev-low-fill", "bg-sev-low-mark"],
    ["none", "bg-transparent", "bg-sev-none-mark"],
  ] as const)("fills the %s badge with %s, with a %s dot", (severity, fill, dot) => {
    render(<SeverityBadge severity={severity} />);
    const badge = screen.getByText(SEVERITY_STYLES[severity].label);

    expect([...badge.classList].filter((cls) => cls.startsWith("bg-"))).toEqual([fill]);
    expect(badge.firstElementChild).toHaveClass(dot);
  });

  // Before S6-T1, "modified" was amber and medium yellow, so a modified file with a medium finding
  // showed two badges that looked alike. A status is now colored text on a transparent badge.
  it("colors a modified file's status badge unlike its medium severity badge", () => {
    render(<ChangedFilesTable analysis={buildAnalysis([FILES.medium])} />);
    const table = within(screen.getByRole("table"));
    const status = table.getByText("modified");
    const severity = table.getByText("Medium");

    expect(status).toHaveClass("bg-transparent");
    expect(colorsOf(status)).not.toHaveLength(0);
    expect(colorsOf(severity)).not.toHaveLength(0);
    expect(colorsOf(status).filter((color) => colorsOf(severity).includes(color))).toEqual([]);
  });
});
