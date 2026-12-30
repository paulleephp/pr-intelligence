// Download JSON (S7-T4; D25): the file's name and what it holds.

import type { PRReport } from '@/types/ui/report'

/** "prrev-<owner>-<repo>-<number>.json" (D25). */
export const downloadFileName = ({ metadata }: PRReport): string => {
  const repo = metadata.repository.fullName.replace('/', '-')
  return `prrev-${repo}-${metadata.number}.json`
}

/** Download JSON's document: the prompt as the LLM gets it, its version and the PR. */
export const buildDownloadJson = (
  { metadata }: PRReport,
  prompt: string,
  promptVersion: string,
): string => {
  const document = { promptVersion, pr: { url: metadata.html_url }, prompt }
  return JSON.stringify(document, null, 2)
}
