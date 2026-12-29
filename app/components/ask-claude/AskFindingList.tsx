import type { Pattern } from '@/lib/types/diff/pattern'
import type { AskFindingListProps, AskRow } from '@/types/ui/ask-claude'
import { INSET } from '../_lib/surfaces'
import { SeverityBadge } from '../severity/SeverityBadge'
import { AI_NOTE, SMALL_TEXT } from './styles'

// Where the finding is: the file and its line, or the old file's line for a removed one.
const describeLocation = ({ filename, line, oldLine }: Pattern): string => {
  if (line) return `${filename}:${line}`
  if (oldLine) return `${filename}, removed line ${oldLine}`
  return filename
}

function AskFindingItem({ row }: { row: AskRow }) {
  const { finding, condition, label, reason } = row
  const ruleId = finding?.ruleId

  return (
    <li className="grid gap-1 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        {finding && <SeverityBadge severity={finding.severity} />}
        {condition}
        {ruleId && <span className="font-mono text-faint text-xs">{ruleId}</span>}
      </div>
      {finding && (
        <span className="font-mono text-secondary text-xs [overflow-wrap:anywhere]">
          {describeLocation(finding)}
        </span>
      )}
      {label && <span className="font-medium text-secondary text-xs">{label}</span>}
      <span className={`text-faint ${SMALL_TEXT}`}>{reason}</span>
    </li>
  )
}

/** One list of the section: "Will be sent" or a "Not sent" list, with its count (D33). */
export function AskFindingList({ title, rows, note }: AskFindingListProps) {
  return (
    <div className="grid gap-2">
      <h3 className="font-semibold text-sm">
        {title} <span className="font-normal text-faint">({rows.length})</span>
      </h3>
      {note && <p className={AI_NOTE}>{note}</p>}
      <ul className={`divide-y divide-border ${INSET}`}>
        {rows.map((row) => (
          <AskFindingItem key={row.key} row={row} />
        ))}
      </ul>
    </div>
  )
}
