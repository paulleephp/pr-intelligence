import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Only image processing needs these. "**" also covers the server's own file list, which "/*" misses.
  outputFileTracingExcludes: {
    "**": [
      "node_modules/sharp/**/*",
      "node_modules/@img/**/*",
      "node_modules/@next/safe-image-optimization*/**/*",
    ],
  },
  poweredByHeader: false,
  // Built into the app, so /health tells which commit is running. GitHub Actions sets GITHUB_SHA.
  env: { RELEASE_SHA: process.env.GITHUB_SHA ?? "local" },
  cacheComponents: true,
  partialPrefetching: true,
  // Our server never processes images, so /_next/image is off (it returns 404).
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
