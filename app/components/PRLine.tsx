import { parsePRUrl } from '@/lib/url'
import type { PRLineProps } from '@/types/ui/components'
import { cn } from './_lib/cn'

/** Takes the form's place after a submit (D13): names the PR, and once the analysis is
 *  complete offers "Analyze another PR". The title comes with the results, so it isn't here. */
export function PRLine({ ref, url, complete, onAnalyzeAnother }: PRLineProps) {
  const parsed = parsePRUrl(url)
  const name = parsed ? `${parsed.owner}/${parsed.repo} #${parsed.prNumber}` : url

  return (
    <div
      ref={ref}
      id="analysis"
      className={cn(
        // As tall as the input, so the page below barely moves when one replaces the other.
        'flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2',
        'rounded-control border border-border bg-inset p-3 text-base text-secondary',
        'min-[641px]:py-2 min-[641px]:pr-2 min-[641px]:pl-4',
        // Scroll target on submit: right below the sticky header (64 px) with a gap.
        'scroll-mt-20',
      )}
    >
      <p className="min-w-0 [overflow-wrap:anywhere]">
        {complete ? 'Results for' : 'Analyzing'}{' '}
        <span className="font-mono text-primary">{name}</span>
      </p>
      {complete && (
        <button
          type="button"
          onClick={onAnalyzeAnother}
          className={cn(
            // Outlined, so it doesn't compete with the results or the filled Analyze PR button.
            // ml-auto: on the right even when the row wraps (768 px).
            'ml-auto basis-full whitespace-nowrap rounded-control border-2 border-input-border bg-card p-2.5',
            'font-medium text-base text-primary transition-colors',
            'hover:border-cta hover:text-cta',
            'focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-2',
            'min-[641px]:basis-auto min-[641px]:px-4 min-[641px]:py-1.5',
          )}
        >
          Analyze another PR
        </button>
      )}
    </div>
  )
}
