/**
 * "Files to look at" (S7-T24, D19): changed files a reviewer may want to open that aren't
 * findings. Up to 10 files, one row each with every kind as a tag; more go in closed groups by
 * first kind. The helpers: files-to-look.test.ts.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { FileToReview } from '@/lib/types/diff/files-to-review'
import { LOOK_INTRO } from '../_lib/files-to-look'
import { FilesToLookAt } from '../FilesToLookAt'
import { PRResults } from '../PRResults'
import { buildReport, cleanReport, FILES, UNSCANNED } from './report-fixtures'

const entry = (filename: string, kind: FileToReview['kind'], more: Partial<FileToReview> = {}) => ({
  filename,
  kind,
  ...more,
})

const card = () =>
  screen.getByRole('heading', { name: /^Files to look at/ }).closest('section') as HTMLElement
const tagsOf = (row: HTMLElement) =>
  [...row.querySelectorAll('span span')].map((tag) => tag.textContent)

/** `count` config files, in path order. */
const manyFiles = (count: number): FileToReview[] =>
  Array.from({ length: count }, (_, i) =>
    entry(`config/file-${String(i).padStart(2, '0')}.yml`, 'config'),
  )

describe('FilesToLookAt', () => {
  // The 375 px check on #163: paths break after each /, like Changed files' list.
  it.each([
    ['in the list', [entry('db/migrations/002_x.sql', 'migration')]],
    ['in a group', [entry('db/migrations/002_x.sql', 'migration'), ...manyFiles(10)]],
  ])('lets a path break after each / %s, with its text unchanged', (_where, filesToReview) => {
    render(<FilesToLookAt filesToReview={filesToReview} />)

    const path = within(card()).getByText('db/migrations/002_x.sql')
    expect(path.innerHTML).toBe('db/<wbr>migrations/<wbr>002_x.sql')
  })

  it('renders nothing for an empty list', () => {
    const { container } = render(<FilesToLookAt filesToReview={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('shows the title with the file count and the intro', () => {
    render(
      <FilesToLookAt
        filesToReview={[entry('.env', 'env'), entry('package.json', 'dependencies')]}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Files to look at (2)' })).toBeInTheDocument()
    expect(screen.getByText(LOOK_INTRO)).toBeInTheDocument()
  })

  describe('up to 10 files', () => {
    it('shows one row per file, with every kind as a tag', () => {
      render(
        <FilesToLookAt
          filesToReview={[
            entry('scripts/auth/rotate.sh', 'auth'),
            entry('db/migrations/001.sql', 'migration', { change: 'added' }),
            entry('scripts/auth/rotate.sh', 'script', { likelyPermissionChange: true }),
            entry('.env.example', 'env'),
          ]}
        />,
      )
      const rows = within(card()).getAllByRole('listitem')

      expect(rows.map((row) => row.firstElementChild?.textContent)).toEqual([
        'db/migrations/001.sql',
        '.env.example',
        'scripts/auth/rotate.sh',
      ])
      expect(rows.map(tagsOf)).toEqual([
        ['Migration added'],
        ['Env file'],
        ['Script, likely a permission change', 'Auth'],
      ])
      expect(card().querySelector('details')).toBeNull()
    })

    it('still shows rows, not groups, at exactly 10 files', () => {
      render(<FilesToLookAt filesToReview={manyFiles(10)} />)

      expect(within(card()).getAllByRole('listitem')).toHaveLength(10)
      expect(card().querySelector('details')).toBeNull()
    })
  })

  describe('over 10 files', () => {
    const filesToReview = [
      ...manyFiles(9),
      entry('src/security/csp.ts', 'security'),
      entry('db/migrations/002.sql', 'migration', { change: 'deleted' }),
      entry('db/migrations/002.sql', 'tests'),
      entry('scripts/deploy.sh', 'script', { likelyPermissionChange: true }),
      entry('scripts/deploy.sh', 'infrastructure'),
    ]

    it('groups the files by first kind, closed, in the fixed order, with counts', () => {
      render(<FilesToLookAt filesToReview={filesToReview} />)
      const groups = [...card().querySelectorAll('details')]

      expect(screen.getByRole('heading', { name: 'Files to look at (12)' })).toBeInTheDocument()
      expect(groups.map((group) => group.querySelector('summary')?.textContent)).toEqual([
        'Migrations1',
        'Config9',
        'Infrastructure1',
        'Security1',
      ])
      for (const group of groups) expect(group).not.toHaveAttribute('open')
    })

    it("tags each file with what its group doesn't say", () => {
      render(<FilesToLookAt filesToReview={filesToReview} />)
      const rowIn = (label: string, filename: string) => {
        const group = [...card().querySelectorAll('details')].find((d) =>
          d.querySelector('summary')?.textContent?.startsWith(label),
        ) as HTMLElement
        return within(group).getByText(filename).closest('li') as HTMLElement
      }

      expect(tagsOf(rowIn('Migrations', 'db/migrations/002.sql'))).toEqual([
        'Deleted',
        'also Tests removed',
      ])
      expect(tagsOf(rowIn('Infrastructure', 'scripts/deploy.sh'))).toEqual([
        'also Script, likely a permission change',
      ])
      expect(tagsOf(rowIn('Config', 'config/file-00.yml'))).toEqual([])
    })
  })

  describe('in the report', () => {
    it('lists the files the analysis gives, just above Changed files', () => {
      render(<PRResults report={buildReport([FILES.clean, UNSCANNED.notJsTs])} loading={false} />)
      const look = card()

      expect(within(look).getByText('package.json')).toBeInTheDocument()
      expect(tagsOf(within(look).getByRole('listitem'))).toEqual(['Dependencies'])
      expect(look.nextElementSibling).toContainElement(
        screen.getByRole('heading', { name: /^Changed files/ }),
      )
    })

    it('has no card when there are no such files', () => {
      render(<PRResults report={cleanReport()} loading={false} />)

      expect(screen.queryByRole('heading', { name: /^Files to look at/ })).not.toBeInTheDocument()
    })
  })
})
