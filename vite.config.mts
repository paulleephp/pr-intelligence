import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// The pages (S7-T15): `vite build` writes the hashed JavaScript and CSS to build/site/assets/ and
// index.html; `vite build --ssr` builds src/entry-server.tsx for scripts/prerender.mts, which fills
// in each page's HTML. The API server has its own config (vite.server.config.mts).
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '') } },
  build: {
    outDir: 'build/site',
    emptyOutDir: true,
    // public/ goes into the site once, not into the prerender module.
    copyPublicDir: !isSsrBuild,
    rolldownOptions: {
      // "use client" is a Next.js directive; Vite has no server components, so it means nothing.
      onLog: (level, log, handler) => {
        if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log)
      },
    },
  },
}))
