import { CARD, CARD_TITLE, COUNT, FILE_TYPE_ROW, INSET } from '../_lib/surfaces'
import { StatTile } from '../report/StatTile'
import { Sk, SkSeverity } from './Sk'

const SEVERITY_ROWS = ['critical', 'high', 'medium', 'low', 'none']

// Widths of the rule names in each severity group.
const RULE_GROUPS = [['30ch'], ['34ch', '26ch'], ['28ch']]

export function ProjectInfoSkeleton() {
  return (
    <section className={CARD}>
      <p className={CARD_TITLE}>
        <Sk w="11ch" />
      </p>
      <p className="text-lg">
        <Sk w="14ch" />
      </p>
      <p className="mt-1">
        <Sk w="min(40ch, 100%)" />
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <StatTile label="Stars" value={<Sk w="4ch" />} />
        <StatTile label="Forks" value={<Sk w="3ch" />} />
      </div>
    </section>
  )
}

export function LineChangesSkeleton() {
  return (
    <section className={CARD}>
      <p className={CARD_TITLE}>
        <Sk w="11ch" />
      </p>
      <div className="grid grid-cols-2 gap-3">
        <StatTile label={<Sk w="6ch" />} value={<Sk w="4ch" />} />
        <StatTile label={<Sk w="8ch" />} value={<Sk w="4ch" />} />
        <StatTile label={<Sk w="4ch" />} value={<Sk w="4ch" />} />
        <StatTile label={<Sk w="9ch" />} value={<Sk w="2ch" />} hint={<Sk w="8ch" />} />
      </div>
      <p className="mt-3">
        <Sk w="28ch" />
      </p>
    </section>
  )
}

export function FileSeveritySkeleton() {
  return (
    <section className={CARD}>
      <p className={CARD_TITLE}>
        <Sk w="13ch" />
      </p>
      <div className="space-y-3">
        {SEVERITY_ROWS.map((row) => (
          <div key={row} className="grid grid-cols-[5rem_1fr_2.5rem] items-center gap-3">
            <Sk w="7ch" />
            <span className="h-2.5 rounded-[1px] bg-page" />
            <span className="text-right">
              <Sk w="1ch" />
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

export function RiskSkeleton() {
  return (
    <section className={CARD}>
      <p className={CARD_TITLE}>
        <Sk w="12ch" />
      </p>
      <div className="space-y-5">
        {RULE_GROUPS.map((rules) => (
          <div key={rules[0]} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <SkSeverity />
              <Sk w="9ch" />
            </div>
            {rules.map((width) => (
              <div key={width} className={`flex justify-between gap-3 px-3 py-2 ${INSET}`}>
                <Sk w={width} />
                <span className={`self-start ${COUNT}`}>
                  <Sk w="1ch" />
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

// Three rows, no bars (D11); the real card has one to five.
const FILE_TYPE_ROWS = ['a', 'b', 'c']

export function FileTypesSkeleton() {
  return (
    <section className={CARD}>
      <p className={CARD_TITLE}>
        <Sk w="10ch" />
      </p>
      <div>
        {FILE_TYPE_ROWS.map((row) => (
          <div key={row} className={FILE_TYPE_ROW}>
            <Sk w="7ch" />
            <span className="text-right font-bold">
              <Sk w="1ch" />
            </span>
            <span className="text-right text-xs">
              <Sk w="9ch" />
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
