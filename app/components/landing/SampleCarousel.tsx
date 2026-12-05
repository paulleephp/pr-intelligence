import { useEffect, useRef, useState } from "react";
import { cn } from "../_lib/cn";
import { CARD, CARD_TITLE } from "../_lib/surfaces";
import { SampleCard } from "./SampleCard";
import { SampleDot } from "./SampleDot";
import { SAMPLES } from "./samples";

// After a swipe, wait for the scroll to settle before marking the card in view.
const SETTLE_MS = 120;

// Three cards in a row, one in view; the row makes them equally tall, so the terminal
// below never moves. Swiping and snapping are CSS. The visitor moves it, never a timer.
const TRACK = cn(
  "flex gap-4 overflow-x-auto overscroll-x-contain",
  // One card per snap; a fast swipe can't skip past a card.
  "snap-x snap-mandatory",
  // No scrollbar: the dots show where you are (Firefox, then Chrome and Safari).
  "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  // Slides to a card, or jumps with reduced motion.
  "motion-safe:scroll-smooth",
);

/** "Sample analysis" on the landing page (D9): three made-up results, moved with dots. */
export function SampleCarousel() {
  const trackRef = useRef<HTMLUListElement>(null);
  // The settle timer's id. A ref, not state, so restarting the timer on every scroll event
  // doesn't re-render the component.
  const settleRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [current, setCurrent] = useState(0);
  // The dots need the script; without it they stay hidden and the row can still be swiped.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    // Clears the settle timer if the component unmounts mid-scroll, for example when an
    // analysis starts and the sample leaves the page.
    return () => clearTimeout(settleRef.current);
  }, []);

  const cardOffset = (index: number) => {
    const cards = trackRef.current?.children;
    if (!cards) return 0;
    return (cards[index] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft;
  };

  const show = (index: number) => {
    setCurrent(index);
    // Slides, or jumps with reduced motion (motion-safe:scroll-smooth).
    trackRef.current?.scrollTo({ left: cardOffset(index) });
  };

  const onScroll = () => {
    clearTimeout(settleRef.current);
    settleRef.current = setTimeout(() => {
      // The step between cards: the distance from the first card to the second, which is one
      // card's width plus the 16 px gap. Stop if the row is missing or the step is 0, so
      // there is no division by zero below.
      const track = trackRef.current;
      const step = cardOffset(1);
      if (!track || step === 0) return;
      // Which card is in view: how far the row has scrolled, divided by the step, rounded to
      // the nearest card. Capped at the last card, in case the browser scrolls a pixel past it.
      setCurrent(Math.min(Math.round(track.scrollLeft / step), SAMPLES.length - 1));
    }, SETTLE_MS);
  };

  return (
    <section className="mx-auto mb-10 max-w-3xl min-[641px]:mb-16">
      <h2 className={`${CARD_TITLE} mb-0`}>Sample analysis</h2>
      <p className="mt-1 mb-4 text-base text-secondary">Example data, not a real pull request.</p>
      {/* A list: all three are readable in order by a screen reader, nothing inside is
          focusable. */}
      <ul ref={trackRef} onScroll={onScroll} className={cn("sample-list", TRACK)}>
        {SAMPLES.map((sample) => (
          <li
            key={sample.title}
            className={cn("shrink-0 grow-0 basis-full snap-start snap-always", CARD)}
          >
            <SampleCard sample={sample} />
          </li>
        ))}
      </ul>
      <div hidden={!ready} className="mt-2 flex justify-center">
        {SAMPLES.map((sample, index) => (
          <SampleDot
            key={sample.title}
            label={`Sample ${index + 1} of ${SAMPLES.length}: ${sample.dotLabel}`}
            current={index === current}
            onSelect={() => show(index)}
          />
        ))}
      </div>
    </section>
  );
}
