import type { GeneralReviewListProps } from '@/types/ui/llm'
import { generalReviewLine, groupNotIncluded } from '../_lib/llm-general'
import { INSET } from '../_lib/surfaces'
import { AI_NOTE, SMALL_TEXT } from './styles'

/**
 * A general review (S8-C18) in place of the "Will be sent" list: one line on what Claude gets,
 * then the files left out of the prompt, each reason's names behind its line.
 */
export function GeneralReviewList({ general }: GeneralReviewListProps) {
  const groups = groupNotIncluded(general.notIncluded)

  return (
    <div className="grid gap-3">
      <p className={AI_NOTE}>{generalReviewLine(general.heldBack)}</p>
      {groups.map(({ reason, line, files }) => (
        <details key={reason} className={`group ${INSET}`}>
          <summary className={`cursor-pointer px-3 py-2.5 text-secondary ${SMALL_TEXT}`}>
            {line}
          </summary>
          <ul className="grid gap-1 border-border border-t px-3 py-2.5">
            {files.map((file) => (
              <li key={file} className="font-mono text-secondary text-xs [overflow-wrap:anywhere]">
                {file}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  )
}
