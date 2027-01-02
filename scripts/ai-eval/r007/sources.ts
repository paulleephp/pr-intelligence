// The R03-in-tests study's inputs, all in data/ (gitignored, kept in the private Hugging Face
// dataset): the PRs already saved for the AI eval, and a new sample of public PRs that change test
// files. The folder and data files keep R03's old ID, R007, as saved data does.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR, DATA_FILES, DATA_FILES_PART2, readJsonl } from '../data-files'
import type { SourceFile, SourcePr } from './scan'

export const R03_FILES = {
  /** The repos to sample, as `[{ "owner": …, "repo": … }]`. Kept out of the repo on purpose. */
  repos: 'r007-repos.json',
  /** One line per sampled PR: `{ repo, number, url, files }`, test files only, with patches. */
  pulls: 'r007-pulls.jsonl',
  /** One line per line R03 would find in a test file, either half (scan.ts). */
  findings: 'r007-findings.jsonl',
  /** One line per labelled finding: `{ key, label, labeller, note? }`. */
  labels: 'r007-labels.jsonl',
  /** The counts scan-cli.mts works out. */
  report: 'r007-report.json',
} as const

export const LABELS = ['real', 'fake-but-realistic', 'clearly-fake'] as const
export type Label = (typeof LABELS)[number]
export type Labeller = 'boba' | 'user'
export type LabelRecord = { key: string; label: Label; labeller: Labeller; note?: string }

type SavedPull = { repo: string; number: number; files: SourceFile[] }
type SavedPart2 = { source: string; files: SourceFile[] }

const has = (file: string): boolean => existsSync(join(DATA_DIR, file))

const fromPulls = (source: string, file: string): SourcePr[] =>
  has(file)
    ? readJsonl<SavedPull>(file).map(({ repo, number, files }) => ({
        source,
        pr: `${repo}#${number}`,
        files,
      }))
    : []

const PR_URL = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)$/

const fromPart2 = (): SourcePr[] =>
  has(DATA_FILES_PART2.prFiles)
    ? readJsonl<SavedPart2>(DATA_FILES_PART2.prFiles).map(({ source, files }) => {
        const [, repo, number] = PR_URL.exec(source) ?? []
        return { source: 'part2', pr: repo ? `${repo}#${number}` : source, files }
      })
    : []

/** Every saved PR once: a PR in several sources keeps the first. */
export const readSources = (): SourcePr[] => {
  const all = [
    ...fromPulls('part1', DATA_FILES.pulls),
    ...fromPart2(),
    ...fromPulls('sample', R03_FILES.pulls),
  ]
  const seen = new Set<string>()
  return all.filter(({ pr }) => !seen.has(pr) && seen.add(pr))
}

export const readLabels = (): LabelRecord[] =>
  has(R03_FILES.labels) ? readJsonl<LabelRecord>(R03_FILES.labels) : []
