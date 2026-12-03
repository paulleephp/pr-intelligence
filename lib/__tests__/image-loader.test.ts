/**
 * The custom next/image loader (P18, #68). /_next/image is off on our server, so every image URL
 * must point straight at GitHub, which resizes the avatar itself with `s=<pixels>`.
 */
import { describe, expect, it } from "vitest";
import githubAvatarLoader from "@/lib/image-loader";

const AVATAR = "https://avatars.githubusercontent.com/u/123";

describe("githubAvatarLoader", () => {
  // PRSummary's avatar is 24 px, so next/image asks for 32 (1x) and 48 (2x).
  it.each([32, 48])("asks GitHub for a %i px avatar", (width) => {
    expect(githubAvatarLoader({ src: AVATAR, width })).toBe(`${AVATAR}?s=${width}`);
  });

  it.each([
    ["keeps another query parameter", `${AVATAR}?v=4`, `${AVATAR}?v=4&s=48`],
    [
      "replaces an existing size, not adding a second one",
      `${AVATAR}?s=460&v=4`,
      `${AVATAR}?s=48&v=4`,
    ],
  ])("%s", (_, src, expected) => {
    expect(githubAvatarLoader({ src, width: 48 })).toBe(expected);
  });

  it("points at GitHub, never at /_next/image", () => {
    const url = new URL(githubAvatarLoader({ src: `${AVATAR}?v=4`, width: 32, quality: 75 }));

    expect(url.origin).toBe("https://avatars.githubusercontent.com");
    expect(url.pathname).toBe("/u/123");
    expect(url.href).not.toContain("/_next/image");
  });
});
