import type { AskCalloutProps } from '@/types/ui/ask-claude'
import { RING_ICON } from './styles'

/** A state message (design/css/ai.css .callout): "i" for information, "!" for a problem. */
export function AskCallout({ title, body, warning = false }: AskCalloutProps) {
  const icon = warning ? '!' : 'i'
  const tone = warning ? 'text-sev-medium' : 'text-faint'

  return (
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className={`${RING_ICON} ${tone}`}>
        {icon}
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        {body && <p className="text-secondary">{body}</p>}
      </div>
    </div>
  )
}
