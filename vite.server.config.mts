import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Bundles the API server and its packages into build/server.js. The pages have their own config
// (vite.config.mts).
// `pnpm run dev` loads this file too (command 'serve'), for the API beside the pages.
export default defineConfig(({ command }) => ({
  publicDir: false,
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '') } },
  // Built into the server, so /health tells which commit is running. GitHub Actions sets GITHUB_SHA.
  define: {
    'process.env.RELEASE_SHA': JSON.stringify(process.env.GITHUB_SHA ?? 'local'),
    // e2e replay (S7-T30) is for local runs: in the build the flag is always undefined, so the
    // replay code is dead and E2E_RECORDINGS set on the server changes nothing.
    ...(command === 'build' && { 'process.env.E2E_RECORDINGS': 'undefined' }),
  },
  ssr: { noExternal: true },
  build: {
    ssr: 'server/index.ts',
    outDir: 'build',
    emptyOutDir: true,
    target: 'node26',
    // CommonJS, because the release has no package.json to say otherwise.
    rolldownOptions: { output: { entryFileNames: 'server.js', format: 'cjs' } },
  },
}))
