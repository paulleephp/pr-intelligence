import type { SeverityBarProps } from "@/types/ui/components";
import { SEVERITY_STYLES } from "../_lib/severity";

export function SeverityBar({ counts, order, ariaLabel, legendGap = "gap-x-5" }: SeverityBarProps) {
  const total = order.reduce((sum, level) => sum + (counts[level] ?? 0), 0);
  const segments = order.filter((level) => (counts[level] ?? 0) > 0);

  return (
    <div className="space-y-3">
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-[1px] bg-page"
      >
        {segments.map((level) => (
          <div
            key={level}
            className={SEVERITY_STYLES[level].bar}
            style={{ width: `${((counts[level] ?? 0) / total) * 100}%` }}
          />
        ))}
      </div>
      <ul className={`flex flex-wrap gap-y-2 ${legendGap}`}>
        {order.map((level) => {
          const count = counts[level] ?? 0;
          const style = SEVERITY_STYLES[level];
          return (
            <li key={level} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
              <span className="text-secondary">{style.label}</span>
              <span className={`font-bold tabular-nums ${count ? style.text : "text-faint"}`}>
                {count}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
