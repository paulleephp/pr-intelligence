/**
 * app/components/AffectedAreas.tsx: part of the Blast radius section since S7-T9 (D16). It always
 * renders, with NO_AREAS_TEXT when no finding falls in an area, with or without findings.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { NO_AREAS_TEXT } from '../_lib/areas'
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
    ['only a finding from a rule with no area (R013)', [FILES.medium]],
    ['no findings at all', [FILES.clean, UNSCANNED.binary, UNSCANNED.notJsTs]],
  ])('shows its heading and the no-areas text for %s', (_, files) => {
    render(<AffectedAreas analysis={buildAnalysis(files)} />)

    expect(screen.getByRole('heading', { level: 3, name: 'Affected areas' })).toBeInTheDocument()
    expect(screen.getByText(NO_AREAS_TEXT)).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).toBeNull()
  })

  // banh-mi, #131: areas come only from path-rule findings, so a PR can have findings and no area.
  it('names the areas in the no-areas text', () => {
    expect(NO_AREAS_TEXT).toBe('None: no finding falls in an area (Auth, Tests or Security).')
  })

  it("shows each area with its file count, then each file's name, status and severity", () => {
    render(
      <AffectedAreas
        analysis={buildAnalysis([FILES.low, removedTest, UNSCANNED.deletedSecurity])}
      />,
    )

    expect(screen.getByRole('heading', { level: 3, name: 'Affected areas' })).toBeInTheDocument()
    expect(screen.queryByText(NO_AREAS_TEXT)).toBeNull()
    expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual([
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
      ['auth.config.ts', 'modified', 'Low'],
      ['src/__tests__/users.test.ts', 'removed', 'Medium'],
      ['src/security/legacy.ts', 'removed', 'Low'],
    ])
  })
})
