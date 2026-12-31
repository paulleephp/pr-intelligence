// The message Claude reads for one PR (AI eval Part 2, S7.2-T19; "Ask Claude", S7-T1): the PR's
// own text, then the marked lines grouped by area, never our rule, condition or severity.

import type { NotIncludedFile } from './ask-claude'

/** A line of a patch, with its `+`/`-`/space marker kept. */
export interface PatchLine {
  text: string
  marker: string
  newLine: number
  /** The line in the old file, for removed and unchanged lines (S7.2-T19). */
  oldLine?: number
  hunk: number
}

/** One changed file as GitHub lists it; JS/TS files keep their patch. */
export interface PrFile {
  filename: string
  status: string
  additions: number
  deletions: number
  patch?: string
}

/** The PR's own text, as its author wrote it. */
export interface PrText {
  /** Absent only when it may hold a secret ("Ask Claude"). */
  title?: string
  /** Cut at 1,000 characters; absent when empty or when it may hold a secret. */
  description?: string
}

/** The marked line: "removed" counts in the old file, "added" in the new one. */
export interface MarkedLine {
  side: 'removed' | 'added'
  number: number
}

/** One finding in the request: where it is, with no claim of ours (S7.2-T19). */
export interface FindingItem {
  /** The id the answer echoes and the snippet's gutter shows. */
  id: string
  file: string
  line: MarkedLine
}

/** Diff lines of one file as Claude reads them, @@ headers kept. */
export interface Snippet {
  file: string
  text: string
}

/** One of the PR's JS/TS files in the request's file list. */
export interface ChangedFileEntry {
  file: string
  additions: number
  deletions: number
}

/** The sent findings of one area, spread across files. */
export interface AreaGroup {
  area: string
  findings: FindingItem[]
  /** How many of the area's findings the cap left out; absent when none. */
  omittedFindings?: number
}

/** The JSON Claude gets for one PR (the user's schema, 2026-12-24). */
export interface PrRequest {
  pr: PrText
  areas: AreaGroup[]
  /** Present when `snippets` holds every listed file's whole patch (whole-patch.ts). */
  wholePatch?: true
  /** The findings' files, their excerpts merged, marked lines tagged "[id]" in the gutter. */
  snippets: Snippet[]
  /** The PR's JS/TS files with their counts; absent for a hand-written eval case. */
  changedFiles?: ChangedFileEntry[]
  /** Context only: added lines in other files that match our auth patterns; absent when none. */
  otherFiles?: Snippet[]
}

/** One marked line's share of its file's patch: lines[start..end], with the marked one at index. */
export interface LineExcerpt {
  lines: PatchLine[]
  headers: string[]
  index: number
  start: number
  end: number
}

/** A finding on its way into a request: its item, its area, its excerpt and what caps it. */
export interface MarkedFinding {
  item: FindingItem
  area: string
  excerpt: LineExcerpt
  /** The cap's group: the area in the eval, the rule in "Ask Claude". */
  capKey: string
}

/**
 * The JSON Claude gets for a general review (S8-C18): no findings, the included files' whole
 * patches, and the files left out with why.
 */
export interface GeneralReviewRequest {
  pr: PrText
  changedFiles: ChangedFileEntry[]
  patches: Snippet[]
  notIncluded?: NotIncludedFile[]
}
