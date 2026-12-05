import { CARD, INSET, LABEL, METRIC_ROW } from "../_lib/surfaces";
import { StatTile } from "../report/StatTile";
import { Sk, SkBadge, SkSeverity } from "./Sk";

const LEGEND_ITEMS = ["critical", "high", "medium", "low"];

// PRSummary with blocks for the data. A label is real text only if it's in the same place
// in every result; a PR with no findings has no severity distribution (D3, D4).
export function SummarySkeleton() {
  return (
    <section className={CARD}>
      <div className="flex flex-col gap-4 min-[641px]:flex-row min-[641px]:items-start min-[641px]:justify-between">
        <div className="min-w-0 space-y-2">
          <div>
            <p className="text-xs">
              <Sk w="12ch" />
            </p>
            <p className="mt-1 text-xl">
              <Sk w="min(26ch, 60vw)" />
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-border" />
            <Sk w="9ch" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={LABEL}>
            <Sk w="12ch" />
          </span>
          <SkSeverity />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 min-[641px]:grid-cols-3">
        <StatTile label="Files changed" value={<Sk w="2ch" />} />
        <StatTile label="Lines changed" value={<Sk w="3ch" />} hint={<Sk w="11ch" />} />
        <StatTile label="Risk findings" value={<Sk w="2ch" />} />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <p className={`mb-3 ${LABEL}`}>
            <Sk w="20ch" />
          </p>
          <div className="h-2.5 rounded-[1px] bg-page" />
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {LEGEND_ITEMS.map((item) => (
              <Sk key={item} w="9ch" />
            ))}
          </div>
        </div>
        <BlastRadiusSkeleton />
      </div>
    </section>
  );
}

function BlastRadiusSkeleton() {
  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className={`font-bold ${LABEL}`}>Blast radius</p>
        <SkBadge w="6ch" />
      </div>
      <div className={`divide-y divide-border ${INSET}`}>
        <div className={METRIC_ROW}>
          <p className={LABEL}>Files</p>
          <div className="flex items-start justify-between gap-2">
            <Sk w="12ch" />
            <SkBadge w="6ch" />
          </div>
        </div>
        <div className={METRIC_ROW}>
          <p className={LABEL}>Modules</p>
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2">
              <p>
                <Sk w="9ch" />
              </p>
              <p className="w-fit rounded border border-border px-1.5 py-px font-mono text-xs leading-[normal]">
                <Sk w="8ch" />
              </p>
            </div>
            <SkBadge w="6ch" />
          </div>
        </div>
        <div className={METRIC_ROW}>
          <p className={LABEL}>Tests</p>
          <Sk w="18ch" />
        </div>
      </div>
    </div>
  );
}
