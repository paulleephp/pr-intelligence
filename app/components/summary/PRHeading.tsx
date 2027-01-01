import type { PRHeadingProps } from '@/types/ui/summary'
import { PR_STATE_STYLES } from '../_lib/file-display'
import { formatShortDate, formatTimestamp } from '../_lib/format'
import { Avatar } from '../Avatar'

// D16: the project starts the line, linked to the repository.
function ProjectLine({ metadata }: PRHeadingProps) {
  const { repository } = metadata
  const stateStyle = PR_STATE_STYLES[metadata.state]

  return (
    <p className="text-faint text-xs">
      <a
        href={repository.url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-secondary underline underline-offset-2"
      >
        {repository.fullName}
      </a>{' '}
      · PR #{metadata.number} · <span className={stateStyle.text}>{stateStyle.label}</span>
    </p>
  )
}

function AuthorLine({ metadata }: PRHeadingProps) {
  const opened = formatShortDate(metadata.createdAt)

  return (
    <div className="flex items-center gap-2 text-secondary">
      <Avatar
        src={metadata.user.avatar_url}
        alt={metadata.user.login}
        size={24}
        className="rounded-full"
      />
      <span>
        @{metadata.user.login}
        {opened && (
          <>
            {' · opened '}
            <time
              dateTime={metadata.createdAt}
              title={formatTimestamp(metadata.createdAt) ?? undefined}
            >
              {opened}
            </time>
          </>
        )}
      </span>
    </div>
  )
}

/** The PR's project, number and state, its title linked to GitHub, and who opened it when. */
export function PRHeading({ metadata }: PRHeadingProps) {
  return (
    <div className="min-w-0 space-y-2">
      <div>
        <ProjectLine metadata={metadata} />
        <h2 className="mt-1 font-semibold text-xl">
          <a
            href={metadata.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-cta"
          >
            {metadata.title}
          </a>
        </h2>
      </div>
      <AuthorLine metadata={metadata} />
    </div>
  )
}
