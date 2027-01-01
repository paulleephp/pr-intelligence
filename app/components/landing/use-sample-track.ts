import { useEffect, useRef, useState } from 'react'
import { SAMPLES } from './samples'

// After a swipe, wait for the scroll to settle before marking the card in view.
const SETTLE_MS = 120

/** The sample row's scroll position: which card is in view, and a way to move to another. */
export function useSampleTrack() {
  const trackRef = useRef<HTMLUListElement>(null)
  // The settle timer's id. A ref, not state, so restarting the timer on every scroll event
  // doesn't re-render the component.
  const settleRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [current, setCurrent] = useState(0)
  // The dots need the script; without it they stay hidden and the row can still be swiped.
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setReady(true)
    // Clears the settle timer if the component unmounts mid-scroll, for example when an
    // analysis starts and the sample leaves the page.
    return () => clearTimeout(settleRef.current)
  }, [])

  const cardOffset = (index: number) => {
    const cards = trackRef.current?.children
    if (!cards) return 0

    return (cards[index] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft
  }

  const show = (index: number) => {
    setCurrent(index)
    // Slides, or jumps with reduced motion (motion-safe:scroll-smooth).
    trackRef.current?.scrollTo({ left: cardOffset(index) })
  }

  const onScroll = () => {
    clearTimeout(settleRef.current)
    settleRef.current = setTimeout(() => {
      // The step between cards: the distance from the first card to the second, which is one
      // card's width plus the 16 px gap. Stop if the row is missing or the step is 0, so
      // there is no division by zero below.
      const track = trackRef.current
      const step = cardOffset(1)
      if (!track || step === 0) return

      // Which card is in view: how far the row has scrolled, divided by the step, rounded to
      // the nearest card. Capped at the last card, in case the browser scrolls a pixel past it.
      setCurrent(Math.min(Math.round(track.scrollLeft / step), SAMPLES.length - 1))
    }, SETTLE_MS)
  }

  return { trackRef, current, ready, show, onScroll }
}
