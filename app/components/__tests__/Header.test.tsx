/**
 * Header: the logo and the link to the project (S6-T3).
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import type { ImageProps } from "next/image";
import { describe, expect, it, vi } from "vitest";
import githubAvatarLoader from "@/lib/image-loader";
import { Header } from "../Header";

// Vitest doesn't read next.config.ts, so set the app's image loader here. It only takes full avatar
// URLs: without `unoptimized`, it throws on the mark's path.
vi.mock("next/image", async (importOriginal) => {
  const { default: Image } = await importOriginal<typeof import("next/image")>();
  return { default: (props: ImageProps) => <Image loader={githubAvatarLoader} {...props} /> };
});

const MARK = "/images/logos/mark.svg";

describe("Header", () => {
  // The name is right next to the mark, so the image has an empty alt and no role.
  it("shows the mark and the name", () => {
    const { container } = render(<Header />);
    const mark = container.querySelector("img");

    expect(mark).toHaveAttribute("src", MARK);
    expect(mark).toHaveAttribute("alt", "");
    expect(screen.getByText("PR Intelligence")).toBeInTheDocument();
  });

  // User, 2026-12-04: "we don't really have a dashboard", so its link went.
  it("has one link, to the project on GitHub, in a new tab", () => {
    render(<Header />);
    const link = screen.getByRole("link"); // fails on a second link

    expect(link).toHaveTextContent("GitHub");
    expect(link).toHaveAttribute("href", "https://github.com/paulleephp/pr-intelligence");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  // Next.js makes app/icon.svg the tab icon by its name, so nothing else refers to it.
  it.each([
    ["the mark", `public${MARK}`],
    ["the tab icon", "app/icon.svg"],
  ])("has the file for %s: %s", (_, file) => {
    expect(existsSync(join(process.cwd(), file))).toBe(true);
  });
});
