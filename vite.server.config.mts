import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Bundles the API server and its packages into build/server.js. The pages are built by Next.js.
export default defineConfig({
  publicDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, "") } },
  // Built into the server, so /health tells which commit is running. GitHub Actions sets GITHUB_SHA.
  define: { "process.env.RELEASE_SHA": JSON.stringify(process.env.GITHUB_SHA ?? "local") },
  ssr: { noExternal: true },
  build: {
    ssr: "server/index.ts",
    outDir: "build",
    emptyOutDir: true,
    target: "node26",
    // CommonJS, because the release has no package.json to say otherwise.
    rolldownOptions: { output: { entryFileNames: "server.js", format: "cjs" } },
  },
});
