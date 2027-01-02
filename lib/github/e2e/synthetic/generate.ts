import type { GeneratedFile, SyntheticPr } from '@/lib/types/github/synthetic'
import { prRecording, repoRecording, SYNTHETIC_OWNER, SYNTHETIC_REPO } from './github-data'
import { MANY_FILES, SECRET_AND_CRYPTO } from './prs-extra'
import { AREAS, MIXED_FILES, NOT_JS_OR_TS } from './prs-mirrored'

/** Every synthetic PR, by number. */
export const SYNTHETIC_PRS: readonly SyntheticPr[] = [
  MIXED_FILES,
  NOT_JS_OR_TS,
  AREAS,
  SECRET_AND_CRYPTO,
  MANY_FILES,
]

const asJson = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`

// Named as lib/github/e2e/recordings.mts reads them: owner__repo__number.json, lower case.
const baseName = `${SYNTHETIC_OWNER}__${SYNTHETIC_REPO}`.toLowerCase()

/** The files of e2e/synthetic/: one recording per PR and one for the repository. */
export const generateRecordings = (): GeneratedFile[] => {
  const prFiles = SYNTHETIC_PRS.map((pr) => ({
    name: `${baseName}__${pr.number}.json`,
    text: asJson(prRecording(pr)),
  }))
  const repoFile = { name: `${baseName}.json`, text: asJson(repoRecording()) }
  return [...prFiles, repoFile]
}
