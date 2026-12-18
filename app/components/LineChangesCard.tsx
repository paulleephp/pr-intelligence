import type { LineChangesCardProps } from '@/types/ui/components'
import { CARD, CARD_TITLE } from './_lib/surfaces'
import { LineChanges } from './report/LineChanges'

export function LineChangesCard({ summary }: LineChangesCardProps) {
  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>Line changes</h2>
      <LineChanges summary={summary} />
    </section>
  )
}
