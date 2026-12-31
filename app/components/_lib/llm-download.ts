// "Download prompt" (S8-C17): the file holds the prompt exactly as it's copied, so its name is
// all there is to build.

import type { PRReport } from '@/types/ui/report'

/** "prrev-<owner>-<repo>-<number>.md": the prompt is Markdown, as Claude reads it. */
export const downloadFileName = ({ metadata }: PRReport): string => {
  const repo = metadata.repository.fullName.replace('/', '-')
  return `prrev-${repo}-${metadata.number}.md`
}
