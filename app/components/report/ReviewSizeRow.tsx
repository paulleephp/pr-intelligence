import type { ReviewSizeRowProps } from '@/types/ui/components'
import {
  describeReviewSize,
  REVIEW_SIZE_RULE_ID,
  REVIEW_SIZE_WHY,
  WHOLE_PR_LABEL,
} from '../_lib/size'
import { COUNT, INSET } from '../_lib/surfaces'

/** R008 in its severity group (D20). Not tied to a file, so nothing to open. */
export function ReviewSizeRow({ lines }: ReviewSizeRowProps) {
  return (
    <div className={`flex items-center justify-between gap-3 px-3 py-2 ${INSET}`}>
      <span className="min-w-0">
        {describeReviewSize(lines)}
        <span className="ml-2 font-mono text-faint text-xs">{REVIEW_SIZE_RULE_ID}</span>
        <span className="mt-0.5 block text-faint text-xs">{REVIEW_SIZE_WHY}</span>
      </span>
      <span className={`self-start whitespace-nowrap ${COUNT}`}>{WHOLE_PR_LABEL}</span>
    </div>
  )
}
