// S7-T21 part 1: how long an analysis takes, and whether any regex can backtrack badly.
// Not part of the build or the deploy. Run once, by hand (a light run under AGENTS.md):
//   npx vite-node --config vite.server.config.mts scripts/perf/analysis-timing.ts
// The first run fetches the PR's files from GitHub (3 requests) into .scratch/perf/; later runs
// use the saved copy and make no GitHub requests.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Octokit } from '@octokit/rest'
import { check } from 'recheck'
import type { ChangedFile } from '@/types/pr/metadata'

const PR = { owner: 'twentyhq', repo: 'twenty', pull_number: 29288 } // 284 files, TypeScript
const SAVED = join('.scratch', 'perf', `${PR.owner}-${PR.repo}-${PR.pull_number}.json`)
const RUNS = 5
const SYNTHETIC_FILES = 300
const LONG_LINE_LENGTH = 10_000
const CHECK_TIMEOUT_MS = 10_000
const ATTACK_PATH_LENGTH = 4_000 // Git allows longer paths, but GitHub repos rarely have them.
// Source folders whose exported regexes are checked.
const REGEX_FOLDERS = ['lib', 'server/lib']

// Record every RegExp built with `new RegExp`, which includes everything verboseRegex builds,
// even pieces that aren't exported and regexes built while an analysis runs.
const built = new Map<string, RegExp>()
const NativeRegExp = RegExp
const record = (regex: RegExp): RegExp => {
  built.set(`/${regex.source}/${regex.flags}`, regex)
  return regex
}
// A Proxy, not a subclass: the regexes stay native, so Vite's own regexes keep working.
globalThis.RegExp = new Proxy(NativeRegExp, {
  construct: (target, args) => record(Reflect.construct(target, args)),
  apply: (target, _this, args) => record(Reflect.apply(target, undefined, args)),
})

const loadFiles = async (): Promise<ChangedFile[]> => {
  if (!existsSync(SAVED)) {
    const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN })
    const files = await octokit.paginate(octokit.pulls.listFiles, { ...PR, per_page: 100 })
    mkdirSync(join('.scratch', 'perf'), { recursive: true })
    writeFileSync(SAVED, JSON.stringify(files))
  }
  const raw = JSON.parse(readFileSync(SAVED, 'utf8')) as Record<string, unknown>[]
  return raw.map((file) => ({
    filename: String(file.filename),
    status: file.status as ChangedFile['status'],
    additions: Number(file.additions ?? 0),
    deletions: Number(file.deletions ?? 0),
    patch: typeof file.patch === 'string' ? file.patch : '',
  }))
}

// Long added lines of the characters the patterns care about: letters, spaces, quotes, =, ${.
const longLines = (): string[] => {
  const pieces = ['a', ' ', '"', "'", '`', '=', '${', 'password_', '\\', ':']
  return pieces.map((piece) => `+const k = ${piece.repeat(LONG_LINE_LENGTH / piece.length)}`)
}

const syntheticFiles = (files: ChangedFile[]): ChangedFile[] => {
  const lines = longLines()
  return Array.from({ length: SYNTHETIC_FILES }, (_, index) => {
    const file = files[index % files.length]
    const patch = `@@ -1,1 +1,${lines.length + 1} @@\n${lines.join('\n')}\n${file.patch}`
    return { ...file, filename: `synthetic/${index}-${file.filename}`, patch }
  })
}

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const time = async (label: string, files: ChangedFile[]): Promise<void> => {
  const { analyzeDiff, summarizePr } = await import('@/lib/diff/core')
  const runs: number[] = []
  for (let run = 0; run < RUNS; run++) {
    const start = performance.now()
    summarizePr(files)
    analyzeDiff(files)
    runs.push(performance.now() - start)
  }
  const ms = (value: number) => `${value.toFixed(1)} ms`
  console.log(
    `${label}: ${files.length} files, median ${ms(median(runs))}, slowest ${ms(Math.max(...runs))}`,
  )
}

const sourceFiles = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.ts$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => !path.includes('__tests__'))

// Regex literals in exported values (arrays and objects too) aren't built with `new RegExp`.
const collectExported = (value: unknown, depth = 0): void => {
  if (value instanceof NativeRegExp) {
    built.set(`/${value.source}/${value.flags}`, value)
  } else if (depth < 4 && value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) collectExported(item, depth + 1)
  }
}

// Each attack the checker found, as an added line (whole) and inside a file path (cut).
const attackFiles = (attacks: string[]): ChangedFile[] =>
  attacks.map((attack, index) => ({
    filename: `src/attack-${index}/${attack.slice(0, ATTACK_PATH_LENGTH).replace(/\n/g, '')}.ts`,
    status: 'modified',
    additions: 1,
    deletions: 0,
    patch: `@@ -1,1 +1,2 @@\n+${attack.replace(/\n/g, ' ')}`,
  }))

const checkRegexes = async (): Promise<string[]> => {
  for (const folder of REGEX_FOLDERS) {
    for (const path of sourceFiles(folder)) {
      collectExported(await import(join(process.cwd(), path)))
    }
  }
  const results = { safe: 0, vulnerable: [] as string[], unknown: [] as string[] }
  const attacks: string[] = []
  for (const [label, regex] of built) {
    const result = await check(regex.source, regex.flags, { timeout: CHECK_TIMEOUT_MS })
    if (result.status === 'safe') {
      results.safe++
    } else if (result.status === 'vulnerable') {
      attacks.push(result.attack.string)
      const attack = result.attack.pattern.slice(0, 120)
      results.vulnerable.push(`${label}\n    ${result.complexity.summary}; attack: ${attack}`)
    } else {
      results.unknown.push(`${label.slice(0, 160)}\n    ${result.error.kind}`)
    }
  }
  console.log(`\nregexes checked: ${built.size}, safe: ${results.safe}`)
  console.log(`vulnerable (${results.vulnerable.length}):\n  ${results.vulnerable.join('\n  ')}`)
  console.log(`unknown (${results.unknown.length}):\n  ${results.unknown.join('\n  ')}`)
  return attacks
}

const files = await loadFiles()
await time('real PR', files)
await time('synthetic worst case', syntheticFiles(files))
const attacks = await checkRegexes()
await time('\nattack strings', attackFiles(attacks))
