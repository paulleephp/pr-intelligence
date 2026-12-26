// Which prompt answered a run's records, so answers from two prompt versions are never uploaded,
// merged or compared as one run (banh-mi's review of #244).
import { EVAL_PROMPT_VERSION } from './prompt'
import type { RunRecord } from './types'

/** Records written before run.ts recorded the version (run 1, 2026-12-25) were all prompt 5. */
export const UNRECORDED_PROMPT_VERSION = '5'

const versionOf = ({ promptVersion }: RunRecord): string =>
  promptVersion ?? UNRECORDED_PROMPT_VERSION

/** The one prompt version of a run's records; throws when they disagree. */
export const promptVersionOf = (records: RunRecord[]): string | undefined => {
  const versions = [...new Set(records.map(versionOf))]
  if (versions.length > 1)
    throw new Error(`The records come from prompts ${versions.join(' and ')}: rerun the whole run.`)
  return versions[0]
}

/** Throws before anything is sent when a --skip run would add answers to another prompt's file. */
export const checkSamePrompt = (earlier: RunRecord[]): void => {
  const version = promptVersionOf(earlier)
  if (version !== undefined && version !== EVAL_PROMPT_VERSION)
    throw new Error(
      `The run's file holds prompt ${version} answers and this is prompt ${EVAL_PROMPT_VERSION}: run it without --skip.`,
    )
}
