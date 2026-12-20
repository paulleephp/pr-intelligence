import type { ModuleListProps } from '@/types/ui/components'
import { SHOW_LESS_LABEL, splitModules } from '../_lib/blast-radius'
import { CHIP } from '../_lib/surfaces'
import { StartCutPath } from '../report/StartCutPath'

const CHIP_STYLE = `block max-w-full ${CHIP}`

const renderChips = (modules: readonly string[]) =>
  modules.map((name) => (
    <li key={name} className="min-w-0 max-w-full">
      <StartCutPath path={name} className={CHIP_STYLE} />
    </li>
  ))

export function ModuleList({ modules }: ModuleListProps) {
  const { shown, hidden } = splitModules(modules)

  if (shown.length === 0) {
    return null
  }

  return (
    <div className="space-y-1.5">
      <ul className="flex flex-wrap gap-1.5">{renderChips(shown)}</ul>
      {hidden.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-secondary text-xs hover:text-primary group-open:mb-1.5">
            <span className="group-open:hidden">+{hidden.length} more</span>
            <span className="hidden group-open:inline">{SHOW_LESS_LABEL}</span>
          </summary>
          <ul className="flex flex-wrap gap-1.5">{renderChips(hidden)}</ul>
        </details>
      )}
    </div>
  )
}
