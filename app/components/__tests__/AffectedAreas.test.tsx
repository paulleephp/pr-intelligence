/**
 * app/components/AffectedAreas.tsx: part of the Blast radius section since S7-T9 (D16). It always
 * renders, with NO_AREAS_TEXT when no finding falls in an area, with or without findings.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { NO_AREAS_TEXT } from '../_lib/areas'
import { AffectedAreas } from '../AffectedAreas'
import { buildAnalysis, FILES, UNSCANNED } from './report-fixtures'

// R08 (a security path), in a folder below it, so the path has two places to break.
const securityFile: ChangedFile = {
  filename: 'src/security/tokens/users.ts',
  status: 'modified',
  additions: 1,
  deletions: 0,
  patch: '@@ -1 +1 @@\n+export const a = 1',
}

describe('AffectedAreas', () => {
  it.each<[string, ChangedFile[]]>([
    ['a PR with no files', []],
    ['only a finding from a rule with no area (R07)', [FILES.medium]],
    ['no findings at all', [FILES.clean, UNSCANNED.binary, UNSCANNED.notJsTs]],
  ])('shows its heading and the no-areas text for %s', (_, files) => {
    render(<AffectedAreas analysis={buildAnalysis(files)} />)

    expect(screen.getByRole('heading', { level: 3, name: 'Affected areas' })).toBeInTheDocument()
    expect(screen.getByText(NO_AREAS_TEXT)).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).toBeNull()
  })

  // banh-mi, #131: areas come only from path-rule findings, so a PR can have findings and no area.
  it('names the areas in the no-areas text', () => {
    expect(NO_AREAS_TEXT).toBe('None: no finding falls in an area (Auth or Security).')
  })

  it("shows each area with its file count, then each file's name, status and severity", () => {
    render(
      <AffectedAreas
        analysis={buildAnalysis([FILES.low, securityFile, UNSCANNED.deletedSecurity])}
      />,
    )

    expect(screen.getByRole('heading', { level: 3, name: 'Affected areas' })).toBeInTheDocument()
    expect(screen.queryByText(NO_AREAS_TEXT)).toBeNull()
    expect(screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual([
      'Auth',
      'Security',
    ])
    expect(screen.getByRole('heading', { name: 'Security' }).nextElementSibling).toHaveTextContent(
      /^2 files$/,
    )
    expect(screen.getByRole('heading', { name: 'Auth' }).nextElementSibling).toHaveTextContent(
      /^1 file$/,
    )
    expect(
      screen.getAllByRole('listitem').map((li) => [...li.children].map((el) => el.textContent)),
    ).toEqual([
      ['auth.config.ts', 'modified', 'Low'],
      ['src/security/legacy.ts', 'removed', 'Low'],
      ['src/security/tokens/users.ts', 'modified', 'Low'],
    ])
  })

  // #178, user's check 1: paths were cut off at 375 px. At 640 px and below the path takes its
  // own line and may break after a "/"; above that it's truncated on one line as before.
  describe('file paths', () => {
    const pathOf = (filename: string) => {
      render(<AffectedAreas analysis={buildAnalysis([FILES.low, securityFile])} />)
      return screen.getByTitle(filename)
    }

    it('may break only after a "/", and keeps the full path in the title', () => {
      const path = pathOf('src/security/tokens/users.ts')

      expect(path.innerHTML).toBe(
        '<bdi dir="ltr">src/<wbr>security/<wbr>tokens/<wbr>users.ts</bdi>',
      )
      expect(path).toHaveTextContent(/^src\/security\/tokens\/users\.ts$/)
    })

    it('at 640 px and below, gives the full path its own line instead of truncating it', () => {
      const path = pathOf('src/security/tokens/users.ts')

      expect(path).toHaveClass('basis-full', '[overflow-wrap:anywhere]')
      expect(path).not.toHaveClass('truncate')
      expect(path.parentElement).toHaveClass('flex-wrap')
    })

    // The path is on its own line at every width, status and badge on the next. Above 640 px
    // it's cut from the start ("…tokens/users.ts") if it still doesn't fit.
    it('above 640 px, keeps the path on its own line, cut from the start', () => {
      const path = pathOf('src/security/tokens/users.ts')

      expect(path).toHaveClass(
        'basis-full',
        'min-[641px]:truncate',
        'min-[641px]:[direction:rtl]',
        'min-[641px]:text-left',
      )
      expect(path).not.toHaveClass(
        '[direction:rtl]',
        'min-[641px]:flex-1',
        'min-[641px]:basis-auto',
      )
      expect(path.parentElement).toHaveClass('flex-wrap')
      expect(path.parentElement).not.toHaveClass('min-[641px]:flex-nowrap')
    })

    it('puts status and badge after the path, on the next line', () => {
      const path = pathOf('src/security/tokens/users.ts')
      const [status, badge] = [...(path.parentElement as HTMLElement).children].slice(1)

      expect(path.parentElement?.firstElementChild).toBe(path)
      expect(status).toHaveTextContent('modified')
      expect(badge).toHaveTextContent('Low')
    })
  })
})
