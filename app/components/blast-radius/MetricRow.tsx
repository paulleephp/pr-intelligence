import type { MetricRowProps } from "@/types/ui/components";
import { LABEL } from "../_lib/surfaces";
import { LevelBadge } from "./LevelBadge";

export function MetricRow({ label, level, children }: MetricRowProps) {
  return (
    <div className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-2 px-3 py-2.5 min-[641px]:grid-cols-[5.5rem_minmax(0,1fr)] min-[641px]:gap-3">
      <dt className={LABEL}>{label}</dt>
      <dd className="min-w-0">
        <div className="flex items-start justify-between gap-2 min-[641px]:gap-3">
          <div className="min-w-0 flex-1">{children}</div>
          {level && <LevelBadge level={level} />}
        </div>
      </dd>
    </div>
  );
}
