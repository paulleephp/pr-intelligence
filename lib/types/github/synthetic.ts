import type { PRFileStatus } from '../diff/file'

/** One changed file of a synthetic PR: its patch is left out for a change GitHub sends none for. */
export interface SyntheticFile {
  filename: string
  status: PRFileStatus
  patch?: string
}

/** A PR made up for the e2e specs, with no real PR behind it. */
export interface SyntheticPr {
  number: number
  title: string
  body: string
  createdAt: string
  mergeable: boolean | null
  files: SyntheticFile[]
}

/** One file the generator writes to e2e/synthetic/: its name and its text. */
export interface GeneratedFile {
  name: string
  text: string
}
