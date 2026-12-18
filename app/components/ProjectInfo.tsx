import type { ProjectInfoProps } from '@/types/ui/components'
import { formatCount } from './_lib/format'
import { buildProjectFacts, PROJECT_INFO_TITLE } from './_lib/project'
import { CARD, CARD_TITLE, CHIP, LABEL } from './_lib/surfaces'
import { StatTile } from './report/StatTile'

const LINK = 'underline underline-offset-2'

const FACT_ROW =
  'grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 border-border border-t py-2.5 [overflow-wrap:anywhere]'

// D16: the project the PR belongs to. Fields GitHub has no value for are left out.
export function ProjectInfo({ repository }: ProjectInfoProps) {
  const { fullName, url, description } = repository
  const { counts, website, release, topics } = buildProjectFacts(repository)
  const hasFacts = Boolean(website || release || topics.length > 0)

  return (
    <section className={CARD}>
      <h2 className={CARD_TITLE}>{PROJECT_INFO_TITLE}</h2>
      <p className="font-semibold text-lg [overflow-wrap:anywhere]">
        <a href={url} target="_blank" rel="noopener noreferrer" className={LINK}>
          {fullName}
        </a>
      </p>
      {description && <p className="mt-1 text-secondary">{description}</p>}
      {counts.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {counts.map(({ label, value }) => (
            <StatTile key={label} label={label} value={formatCount(value)} />
          ))}
        </div>
      )}
      {hasFacts && (
        <dl className="mt-3">
          {website && (
            <div className={FACT_ROW}>
              <dt className={LABEL}>Website</dt>
              <dd>
                <a href={website.url} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {website.text}
                </a>
              </dd>
            </div>
          )}
          {release && (
            <div className={FACT_ROW}>
              <dt className={LABEL}>Latest release</dt>
              <dd>
                <a href={release.url} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {release.name}
                </a>
                {release.date && <span className="text-faint"> · {release.date}</span>}
              </dd>
            </div>
          )}
          {topics.length > 0 && (
            <div className={FACT_ROW}>
              <dt className={LABEL}>Topics</dt>
              <dd>
                <ul className="flex flex-wrap gap-1.5">
                  {topics.map((topic) => (
                    <li key={topic} className={CHIP}>
                      {topic}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  )
}
