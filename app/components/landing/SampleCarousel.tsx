import { cn } from '../_lib/cn'
import { CARD, CARD_TITLE } from '../_lib/surfaces'
import { SampleCard } from './SampleCard'
import { SampleDots } from './SampleDots'
import { SAMPLES } from './samples'
import { useSampleTrack } from './use-sample-track'

// Three cards in a row, one in view; the row makes them equally tall, so the terminal
// below never moves. Swiping and snapping are CSS. The visitor moves it, never a timer.
const TRACK = cn(
  'flex gap-4 overflow-x-auto overscroll-x-contain',
  // One card per snap; a fast swipe can't skip past a card.
  'snap-x snap-mandatory',
  // No scrollbar: the dots show where you are (Firefox, then Chrome and Safari).
  '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
  // Slides to a card, or jumps with reduced motion.
  'motion-safe:scroll-smooth',
)

/** "Sample analysis" on the landing page (D9): three made-up results, moved with dots. */
export function SampleCarousel() {
  const { trackRef, current, ready, show, onScroll } = useSampleTrack()

  return (
    <section className="mx-auto mb-10 max-w-3xl min-[641px]:mb-16">
      <h2 className={`${CARD_TITLE} mb-0`}>Sample analysis</h2>
      <p className="mt-1 mb-4 text-base text-secondary">Example data, not a real pull request.</p>
      {/* A list: all three are readable in order by a screen reader, nothing inside is
          focusable. */}
      <ul ref={trackRef} onScroll={onScroll} className={cn('sample-list', TRACK)}>
        {SAMPLES.map((sample) => (
          <li
            key={sample.title}
            className={cn('shrink-0 grow-0 basis-full snap-start snap-always', CARD)}
          >
            <SampleCard sample={sample} />
          </li>
        ))}
      </ul>
      <SampleDots current={current} ready={ready} onSelect={show} />
    </section>
  )
}
