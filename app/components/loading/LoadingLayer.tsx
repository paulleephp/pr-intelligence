import Image from "next/image";
import { useEffect } from "react";
import type { LoadingLayerProps } from "@/types/ui/components";
import { ANALYZING_LABEL, LOADING_FADE_MS, REDUCED_MOTION_QUERY } from "../_lib/loading";
import { PRResultsSkeleton } from "../PRResultsSkeleton";

const DONE = "absolute inset-0 z-20 overflow-clip animate-loading-out motion-reduce:hidden";

// The skeleton with "Analyzing PR" in front (D4). Once done, it lies over the results and
// fades out; they are already there and usable. A timer removes it, not animationend, which
// never fires when there is no animation. PRAnalyzer tells screen readers about the loading.
export function LoadingLayer({ done, onGone }: LoadingLayerProps) {
  useEffect(() => {
    if (!done) return;
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    const timer = setTimeout(onGone, reducedMotion ? 0 : LOADING_FADE_MS);
    return () => clearTimeout(timer);
  }, [done, onGone]);

  return (
    <div aria-hidden="true" className={`pointer-events-none ${done ? DONE : "relative"}`}>
      <div className="absolute inset-0 z-10">
        <p className="sticky top-[88px] mx-auto mt-4 flex w-fit items-center gap-4 rounded-card border border-status-border bg-card py-3 pr-6 pl-4 font-semibold text-base shadow-float min-[641px]:mt-8">
          {/* The SVG's own reduced-motion rule isn't enough: an SVG in an <img> doesn't
              reliably see the setting, so the page picks the still drawing. */}
          <picture>
            <source media={REDUCED_MOTION_QUERY} srcSet="/images/illustrations/printer-still.svg" />
            <Image
              src="/images/illustrations/printer-printing.svg"
              alt=""
              width={72}
              height={61}
              loading="eager"
              unoptimized
            />
          </picture>
          {ANALYZING_LABEL}
        </p>
      </div>
      <PRResultsSkeleton />
    </div>
  );
}
