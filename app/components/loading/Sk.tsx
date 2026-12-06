import type { SkProps } from "@/types/ui/components";
import { SEVERITY_LABEL } from "../_lib/severity";

// A gray block as tall as the line of text it stands for (1lh), so the skeleton's cards
// keep the height of the real ones (design/loading.css).
export function Sk({ w }: SkProps) {
  return (
    <span className="inline-flex h-[1lh] max-w-full items-center align-top" style={{ width: w }}>
      <span className="h-[0.75em] w-full rounded bg-status-border motion-safe:animate-skeleton" />
    </span>
  );
}

export function SkBadge({ w }: SkProps) {
  return (
    <span className="inline-flex shrink-0 rounded-full border border-sev-none-border px-2.5 py-px text-xs">
      <Sk w={w} />
    </span>
  );
}

// A severity label: the same box as SeverityBadge, so the skeleton keeps its size (D11).
export function SkSeverity() {
  return (
    <span className={`${SEVERITY_LABEL} border-sev-none-border`}>
      <Sk w="5ch" />
    </span>
  );
}
