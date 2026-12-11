import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { AffectedAreas } from '../AffectedAreas'
import { buildAnalysis, FILES, UNSCANNED } from './fixtures'

const removedTest: ChangedFile = {
  filename: 'src/__tests__/users.test.ts',
  status: 'removed',
  additions: 0,
  deletions: 5,
  patch: '',
}

describe('AffectedAreas', () => {
  it.each<[string, ChangedFile[]]>([
    ['a PR with no files', []],
    ['only a made-up low finding (R000 has no area)', [FILES.low]],
    ['no findings at all', [FILES.clean, UNSCANNED.binary, UNSCANNED.notJsTs]],
  ])('renders nothing for %s', (_, files) => {
    const { container } = render(<AffectedAreas analysis={buildAnalysis(files)} />)

    expect(container).toBeEmptyDOMElement()
  })

  it("shows each area with its file count, then each file's name, status and severity", () => {
    render(
      <AffectedAreas
        analysis={buildAnalysis([FILES.medium, removedTest, UNSCANNED.deletedSecurity])}
      />,
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Affected areas' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Auth',
      'Tests',
      'Security',
    ])
    expect(screen.getByRole('heading', { name: 'Tests' }).nextElementSibling).toHaveTextContent(
      /^1 file$/,
    )
    expect(screen.getByRole('heading', { name: 'Auth' }).nextElementSibling).toHaveTextContent(
      /^1 file$/,
    )
    expect(
      screen.getAllByRole('listitem').map((li) => [...li.children].map((el) => el.textContent)),
    ).toEqual([
      ['src/auth/session.ts', 'modified', 'Medium'],
      ['src/__tests__/users.test.ts', 'removed', 'Medium'],
      ['src/security/legacy.ts', 'removed', 'High'],
    ])
  })
})
