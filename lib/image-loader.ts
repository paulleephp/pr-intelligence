"use client";

import type { ImageLoaderProps } from "next/image";

// The app's only remote images are GitHub avatars, which GitHub resizes itself with `s=<pixels>`.
export default function githubAvatarLoader({ src, width }: ImageLoaderProps): string {
  const url = new URL(src);
  url.searchParams.set("s", String(width));
  return url.href;
}
