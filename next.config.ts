import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Only image processing needs sharp. "**" also covers the server's own file list, which "/*" misses.
  outputFileTracingExcludes: {
    "**": ["node_modules/sharp/**/*", "node_modules/@img/**/*"],
  },
  poweredByHeader: false,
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
