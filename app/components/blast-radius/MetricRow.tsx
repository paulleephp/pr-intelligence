import type { MetricRowProps } from "@/types/ui/components";
import { LABEL, METRIC_ROW } from "../_lib/surfaces";
import { LevelBadge } from "./LevelBadge";

export function MetricRow({ label, level, children }: MetricRowProps) {
  return (
    <div className={METRIC_ROW}>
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
