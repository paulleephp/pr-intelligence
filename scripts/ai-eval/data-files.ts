// The data files fetch.mts and count.mts share. They live in data/ (gitignored) as JSON Lines,
// one record per line, and are kept in a private Hugging Face dataset (README.md).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const DATA_DIR = fileURLToPath(new URL('data', import.meta.url))

/** Small enough to commit: the numbers, how the PRs were picked and which were skipped. */
export const SUMMARY_FILE = fileURLToPath(new URL('summary.json', import.meta.url))

export const DATA_FILES = {
  /** One line per PR considered: picked, or skipped with the reason. */
  prs: 'prs.jsonl',
  /** GitHub's repos.get response, one line per repository. */
  repositories: 'repositories.jsonl',
  /** GitHub's pulls.get and pulls.listFiles responses, one line per picked PR. */
  pulls: 'pulls.jsonl',
  /** Our analyzeDiff output, one line per PR. */
  analysis: 'analysis.jsonl',
  /** One line per R002/R012/R013/R015/R016 finding, with its eligibility. */
  findings: 'findings.jsonl',
  /** The payload S7-T1 would build, one line per PR. */
  payloads: 'payloads.jsonl',
} as const

/** S7-T16 Part 2's files, in the same folder and the same Hugging Face dataset. */
export const DATA_FILES_PART2 = {
  /** The confirmed cases: each finding, its file's patch and both labels. */
  cases: 'part2-cases.jsonl',
  /** Every changed file of each case's PR, from GitHub (S7.2-T19): JS/TS files keep their patch. */
  prFiles: 'part2-pr-files.jsonl',
  /** One file per run: Claude's verdict and the scores for each case. */
  run: (run: number): string => `part2-run${run}.jsonl`,
  /** The Braintrust experiment each run wrote to, so ratings-cli.mts can read it back. */
  experiment: (run: number): string => `part2-run${run}-experiment.json`,
  /** The user's useful/partly-useful/obvious/wrong rating per case, exported from Braintrust. */
  ratings: (run: number): string => `part2-ratings-run${run}.jsonl`,
  /** The numbers report-cli.mts works out from the runs. */
  report: 'part2-report.json',
} as const

export const PRS_PER_REPO = 5
export const CANDIDATES_PER_REPO = 50
/** The app refuses PRs with more files (lib/github/constants.ts MAX_CHANGED_FILES). */
export const MAX_CHANGED_FILES = 300

export const SELECTION =
  `The ${PRS_PER_REPO} most recently updated merged PRs per repo, from the latest ` +
  `${CANDIDATES_PER_REPO} closed PRs (sort=updated), skipping bot authors and PRs over ` +
  `${MAX_CHANGED_FILES} files (the app refuses those).`

export const writeJsonl = (file: string, records: unknown[]): void => {
  mkdirSync(DATA_DIR, { recursive: true })
  const lines = records.map((record) => JSON.stringify(record))
  writeFileSync(join(DATA_DIR, file), lines.length ? `${lines.join('\n')}\n` : '')
}

export const writeJson = (file: string, value: unknown): void => {
  mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(join(DATA_DIR, file), `${JSON.stringify(value, null, 2)}\n`)
}

export const readJson = <T>(file: string): T =>
  JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8')) as T

export const readJsonl = <T>(file: string): T[] =>
  readFileSync(join(DATA_DIR, file), 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as T)
