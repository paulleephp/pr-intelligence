import type { StatTileProps } from "@/types/ui/components";
import { INSET, LABEL } from "../_lib/surfaces";

export function StatTile({ label, value, tone = "text-primary", hint }: StatTileProps) {
  return (
    <div className={`p-4 ${INSET}`}>
      <p className={LABEL}>{label}</p>
      <p className={`mt-1 font-bold text-2xl leading-[normal] tabular-nums ${tone}`}>{value}</p>
      {hint && <p className="mt-1 text-faint text-xs">{hint}</p>}
    </div>
  );
}
