import type { GeneratedFile, SyntheticPr } from '@/lib/types/github/synthetic'
import {
  prRecording,
  repoRecording,
  SYNTHETIC_OWNER,
  SYNTHETIC_REPO,
  syntheticPrUrl,
} from './github-data'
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

/** The list of synthetic PR URLs, like e2e/recorded-prs.json for the real ones. */
export const PR_LIST_FILE = 'prs.json'

const asJson = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`

// Named as lib/github/e2e/recordings.mts reads them: owner__repo__number.json, lower case.
const baseName = `${SYNTHETIC_OWNER}__${SYNTHETIC_REPO}`.toLowerCase()

/** The files of e2e/synthetic/: one recording per PR, one for the repository, and the PR list. */
export const generateRecordings = (): GeneratedFile[] => {
  const prFiles = SYNTHETIC_PRS.map((pr) => ({
    name: `${baseName}__${pr.number}.json`,
    text: asJson(prRecording(pr)),
  }))
  const repoFile = { name: `${baseName}.json`, text: asJson(repoRecording()) }
  const prList = {
    name: PR_LIST_FILE,
    text: asJson(SYNTHETIC_PRS.map((pr) => syntheticPrUrl(pr.number))),
  }
  return [...prFiles, repoFile, prList]
}
