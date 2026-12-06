import type { FileSeverityBarsProps } from "@/types/ui/components";
import { FILE_SEVERITY_ORDER, SEVERITY_STYLES } from "../_lib/severity";

/** "Files by severity": one bar per level, as long as its share of the largest level. */
export function FileSeverityBars({ counts }: FileSeverityBarsProps) {
  const maxFiles = Math.max(...Object.values(counts).map((n) => n ?? 0), 1);

  return (
    <ul className="space-y-3">
      {FILE_SEVERITY_ORDER.map((level) => {
        const count = counts[level] ?? 0;
        const style = SEVERITY_STYLES[level];
        const width = `${(count / maxFiles) * 100}%`;
        return (
          <li key={level} className="grid grid-cols-[5rem_1fr_2.5rem] items-center gap-3">
            <span className={style.text}>{style.label}</span>
            <div className="h-2.5 overflow-hidden rounded-[1px] bg-page">
              <div className={`h-full rounded-[1px] ${style.bar}`} style={{ width }} />
            </div>
            <span className="text-right font-bold tabular-nums">{count}</span>
          </li>
        );
      })}
    </ul>
  );
}
