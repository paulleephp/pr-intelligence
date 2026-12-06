import type { SeverityBadgeProps } from "@/types/ui/components";
import { SEVERITY_LABEL, SEVERITY_STYLES } from "../_lib/severity";

export function SeverityBadge({ severity, label }: SeverityBadgeProps) {
  const style = SEVERITY_STYLES[severity];

  return (
    <span className={`${SEVERITY_LABEL} ${style.badge}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.badgeDot}`} />
      {label ?? style.label}
    </span>
  );
}
