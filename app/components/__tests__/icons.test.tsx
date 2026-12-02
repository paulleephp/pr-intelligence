/**
 * Icons (P16, #59): each drawing is a file in public/images/icons/ (STYLEGUIDE "Public Assets"),
 * shown as a CSS mask over bg-current so it keeps the parent's text color. No component draws
 * inline SVG. Where they're used: BlastRadius.test-signal.test.tsx and PRForm.test.tsx.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SpinnerIcon, WarningIcon } from "../icons";

const ICONS = [
  ["WarningIcon", WarningIcon, "/images/icons/warning.svg"],
  ["SpinnerIcon", SpinnerIcon, "/images/icons/spinner.svg"],
] as const;

describe.each(ICONS)("%s", (_, Icon, src) => {
  const renderIcon = (className?: string) =>
    render(<Icon className={className} />).container.firstElementChild as HTMLElement;

  it("is a decorative span, not an inline <svg>", () => {
    const icon = renderIcon();

    expect(icon.tagName).toBe("SPAN");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toBeEmptyDOMElement();
  });

  it(`masks ${src}, scaled to fit, over the text color`, () => {
    const icon = renderIcon();

    expect(icon).toHaveClass("bg-current");
    expect(icon.style.maskImage).toBe(`url(${src})`);
    expect(icon.style.maskRepeat).toBe("no-repeat");
    expect(icon.style.maskSize).toBe("contain");
  });

  // display is an inline style, so a caller's `inline` class (PRForm's spinner) can't drop the size.
  // Regression (#59 review): a <span> sits on the text baseline, about 4 px above the middle of
  // "Analyzing…"; the old <svg> got vertical-align: middle from Tailwind's base styles.
  it("keeps the caller's classes, stays inline-block and is aligned to the middle", () => {
    const icon = renderIcon("inline h-4 w-4 animate-spin");

    expect(icon).toHaveClass("inline", "h-4", "w-4", "animate-spin");
    expect(icon.style.display).toBe("inline-block");
    expect(icon.style.verticalAlign).toBe("middle");
  });

  it(`has its drawing at public${src}, with no hard-coded color`, () => {
    const file = join(process.cwd(), "public", src);

    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, "utf8")).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i);
  });
});

// P16 acceptance (user, 2026-12-02): graphic assets are separate files in the app too.
// Regression: comment lines are skipped. MaskIcon's comment names "<svg>" and used to fail this.
const drawsSvg = (source: string) =>
  source
    .split("\n")
    .some((line) => !/^\s*(\/\/|\/?\*)/.test(line) && /<svg(?:[\s>/]|$)/.test(line));

it("leaves no inline <svg> in the app's components", () => {
  const sources = readdirSync("app", { recursive: true, encoding: "utf8" }).filter(
    (f) => /\.[jt]sx$/.test(f) && !f.includes("__tests__"),
  );

  expect(sources.length).toBeGreaterThan(10);
  expect(sources.filter((f) => drawsSvg(readFileSync(join("app", f), "utf8")))).toEqual([]);
});

it.each([
  ["a comment naming <svg>", "// what Tailwind gives an <svg>.\n * an <svg> here\n", false],
  ["an inline <svg> element", '  return <svg viewBox="0 0 16 16">\n', true],
  ["an <svg> on its own line", "    <svg>\n", true],
  // Regression (#63 review): Biome puts each attribute on its own line, leaving `<svg` at the end.
  ["an <svg> whose attributes wrap", '  <svg\n    viewBox="0 0 16 16"\n', true],
])("the inline-<svg> check gets %s right", (_, source, expected) => {
  expect(drawsSvg(source)).toBe(expected);
});
