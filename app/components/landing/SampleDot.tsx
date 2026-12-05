import type { SampleDotProps } from "@/types/ui/components";
import { cn } from "../_lib/cn";

/** One carousel dot (D9): a button that opens its sample. The open one is filled. */
export function SampleDot({ label, current, onSelect }: SampleDotProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={current}
      onClick={onSelect}
      className={cn(
        // A 44 × 44 px click area around the dot.
        "grid size-11 cursor-pointer place-items-center rounded-control",
        // The dot: the size of the desktop feed holes.
        "before:box-border before:size-3.5 before:rounded-full before:content-['']",
        // A ring with a darker outline than the holes, for 3:1 contrast with the page.
        "before:border-2 before:border-input-border before:bg-strip-bg hover:before:bg-hole-fill",
        // The open sample's dot is filled: a thick border, so it also shows in high-contrast
        // mode. cn() drops the ring's border-2 and outline color for these.
        current && "before:border-7 before:border-cta",
      )}
    />
  );
}
