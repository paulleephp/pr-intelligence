import { useId } from 'react'
import { MAX_PROMPT_BYTES } from '@/lib/shared/ask-claude-limits'
import type { AskColumnsProps, AskRow, AskView, LlmSectionProps } from '@/types/ui/llm'
import { pluralize } from '../_lib/format'
import { promptContents } from '../_lib/llm-general'
import { ASK_GROUPS, buildAskRows, rowsIn } from '../_lib/llm-rows'
import { chooseView, formatKb } from '../_lib/llm-view'
import { CARD, INSET } from '../_lib/surfaces'
import { AskCallout } from './AskCallout'
import { AskFindingList } from './AskFindingList'
import { AskPanel } from './AskPanel'
import { GeneralReviewList } from './GeneralReviewList'
import { AI_GRID, AI_HEADING, AI_LISTS_CELL, AI_NOTE, AI_PANEL_CELL } from './styles'

const TITLE = 'AI assessment'

const COMPLETE = 'The rule results above are complete.'

// A general review that's too large: not even one file's patch fits (S8-C18).
const generalTooLarge = (promptBytes: number | undefined): string => {
  if (promptBytes === undefined) return `Not even one file's changes fit. ${COMPLETE}`

  return `Not even one file's changes fit: the smallest prompt comes to ${formatKb(promptBytes)}. ${COMPLETE}`
}

const tooLargeBody = (view: Extract<AskView, { kind: 'too-large' }>): string => {
  const { sentCount, promptBytes, general } = view
  if (general) return generalTooLarge(promptBytes)

  const size = promptBytes === undefined ? '' : ` comes to ${formatKb(promptBytes)}`
  return `The prompt for ${pluralize(sentCount, 'finding')}${size}. ${COMPLETE}`
}

// The states that replace the "Will be sent" list (design/ai-states.html); the panel stays
// beside them, disabled (S8-C31).
function AskStateCallout({ view }: { view: Exclude<AskView, { kind: 'ready' }> }) {
  switch (view.kind) {
    case 'private':
      return (
        <AskCallout
          title="AI assessment isn't available for private repositories"
          body="The rule results above are complete. Nothing from this PR is sent to AI."
        />
      )

    case 'no-findings':
      return <AskCallout title="Nothing to send to Claude: the rules found nothing." />

    case 'all-deterministic':
      return (
        <AskCallout title="AI wouldn't add anything for this PR: all findings are deterministic" />
      )

    case 'held-back':
      return (
        <AskCallout
          title="Nothing in this PR can be sent to AI"
          body="Its findings are left out for security reasons, come from test files, name a file or the whole PR rather than a line of code, or have a line we couldn't find in the patch. The lists below show why for each one."
        />
      )

    case 'too-large':
      return (
        <AskCallout
          warning
          title={`Too large to ask Claude or copy (over ${formatKb(MAX_PROMPT_BYTES)})`}
          body={tooLargeBody(view)}
        />
      )
  }
}

function NotSentLists({ rows }: { rows: AskRow[] }) {
  const groups = ASK_GROUPS.map((group) => ({ ...group, rows: rowsIn(rows, group.key) }))
  const shown = groups.filter((group) => group.rows.length > 0)
  if (shown.length === 0) return null

  return (
    <div className="grid gap-6">
      {shown.map((group) => (
        <AskFindingList key={group.key} title={group.title} note={group.note} rows={group.rows} />
      ))}
    </div>
  )
}

/**
 * S8-C33: the panel comes first, so on a narrow screen (and to Tab and screen readers) it's the
 * first thing under the description. From lg up it sits in the right column, and the "Not sent"
 * lists stack right under the list or callout in the left one, with no gap between them.
 */
function AskColumns({ panel, children }: AskColumnsProps) {
  return (
    <div className={AI_GRID}>
      <div className={AI_PANEL_CELL}>{panel}</div>
      <div className={AI_LISTS_CELL}>{children}</div>
    </div>
  )
}

/**
 * "AI assessment" (S7-T4; D25, D33, D34): below the rule results, always shown. Which findings
 * "Ask Claude" would send and which it leaves out, each with its reason, and the button. It only
 * exists after a submit, so nothing AI-related is in the prerendered page.
 */
export function LlmSection({ report }: LlmSectionProps) {
  const { analysis } = report
  const rows = buildAskRows(analysis)
  const view = chooseView(analysis, rows)
  const reasonId = useId()

  if (view.kind !== 'ready') {
    return (
      <section className={`grid gap-6 ${CARD}`}>
        <h2 className={AI_HEADING}>{TITLE}</h2>
        <AskColumns panel={<AskPanel disabledBy={reasonId} />}>
          <div id={reasonId} className={`px-4 py-3.5 ${INSET}`}>
            <AskStateCallout view={view} />
          </div>
          <NotSentLists rows={rows} />
        </AskColumns>
      </section>
    )
  }

  const { sentCount, longPrompt, general } = view

  return (
    <section className={`grid gap-6 ${CARD}`}>
      <div className="grid gap-2">
        <h2 className={AI_HEADING}>{TITLE}</h2>
        <p className={AI_NOTE}>
          Optional. The rules above already ran.
          {!general && (
            <>
              {' '}
              For some findings, a rule can tell where something changed but not whether the change
              is harmful. Claude can help judge the {sentCount} below.
            </>
          )}
        </p>
      </div>
      <AskColumns
        panel={
          <AskPanel
            report={report}
            contents={promptContents(sentCount, general !== undefined)}
            general={general !== undefined}
            longPrompt={longPrompt}
          />
        }
      >
        {general ? (
          <GeneralReviewList general={general} />
        ) : (
          <AskFindingList title="Will be sent" rows={rowsIn(rows, 'sent')} />
        )}
        <NotSentLists rows={rows} />
      </AskColumns>
    </section>
  )
}
