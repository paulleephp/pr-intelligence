// Each eval PR's changed files, saved by fetch-files-cli.mts. What a message takes from them is
// in lib/llm/other-files.ts, shared with "Ask Claude".
import type { PrFile } from '@/lib/types/llm/message'
import { DATA_FILES_PART2, readJsonl } from '../data-files'

/** One line of data/part2-pr-files.jsonl. */
export interface PrFiles {
  source: string
  files: PrFile[]
}

/** Each case PR's changed files, by its URL; hand-written cases have none. */
export const readPrFiles = (): Map<string, PrFile[]> =>
  new Map(readJsonl<PrFiles>(DATA_FILES_PART2.prFiles).map(({ source, files }) => [source, files]))
