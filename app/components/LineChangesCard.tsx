import type { LineChangesCardProps } from '@/types/ui/components'
import { describeMarkdown } from './_lib/markdown-note'
import { CARD, CARD_TITLE } from './_lib/surfaces'
import { LineChanges } from './report/LineChanges'

// The Markdown note sits here because these are the counts that leave Markdown out (S7.2-T9).
export function LineChangesCard({ summary, markdown }: LineChangesCardProps) {
  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Line changes</h2>
      <LineChanges summary={summary} />
      {markdown && <p className="mt-3 text-faint">{describeMarkdown(markdown)}</p>}
    </section>
  )
}
