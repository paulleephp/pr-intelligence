// `pnpm run e2e:generate`: writes the synthetic e2e recordings to e2e/synthetic/, made-up PRs in
// the format `pnpm run e2e` replays. The same files come out on every run, so they're committed.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const OUT_DIR = fileURLToPath(new URL('../e2e/synthetic', import.meta.url))

// Vite loads the TypeScript generator with the repo's `@` alias, as `pnpm run dev` does.
const vite = await createServer({
  configFile: 'vite.server.config.mts',
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
})

try {
  const { generateRecordings } = await vite.ssrLoadModule('/lib/github/e2e/synthetic/generate.ts')
  const files: { name: string; text: string }[] = generateRecordings()

  // A PR taken out of the generator leaves no recording behind.
  mkdirSync(OUT_DIR, { recursive: true })
  for (const name of readdirSync(OUT_DIR).filter((file) => file.endsWith('.json'))) {
    rmSync(join(OUT_DIR, name))
  }

  for (const { name, text } of files) {
    writeFileSync(join(OUT_DIR, name), text)
  }
  process.stdout.write(`Wrote ${files.length} files to e2e/synthetic/\n`)
} catch (error) {
  console.error('e2e:generate failed:', error)
  process.exitCode = 1
} finally {
  await vite.close()
}
