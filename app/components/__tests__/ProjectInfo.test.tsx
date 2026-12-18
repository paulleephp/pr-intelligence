/**
 * app/components/ProjectInfo.tsx (D16, S7-T9): the repository the PR belongs to. Fields GitHub has
 * no value for are left out. The helpers behind it: project.test.ts and format.test.ts.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  mappedRelease,
  mappedRepository,
  repositoryFromPrOnly,
} from '@/lib/__tests__/fixtures/github-repository'
import type { RepositoryInfo } from '@/lib/types/github/repository'
import { ProjectInfo } from '../ProjectInfo'

const renderInfo = (overrides: Partial<RepositoryInfo> = {}) =>
  render(<ProjectInfo repository={{ ...mappedRepository, ...overrides }} />)

const tileValue = (label: string) => screen.getByText(label).nextElementSibling

/** One fact's <dd>. */
const fact = (label: string) =>
  within(screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement)

const factLabels = () => [...document.querySelectorAll('dt')].map((dt) => dt.textContent)

describe('ProjectInfo', () => {
  it('shows every field of a repository that has them all', () => {
    renderInfo()
    const name = screen.getByRole('link', { name: 'owner/repo' })

    expect(screen.getByRole('heading', { level: 2, name: 'Project info' })).toBeInTheDocument()
    expect(name).toHaveAttribute('href', 'https://github.com/owner/repo')
    expect(name).toHaveAttribute('target', '_blank')
    expect(screen.getByText('A test repository')).toBeInTheDocument()
    expect(tileValue('Stars')).toHaveTextContent(/^1,234$/)
    expect(tileValue('Forks')).toHaveTextContent(/^56$/)
    expect(factLabels()).toEqual(['Website', 'Latest release', 'Topics'])
  })

  it('shows the website without its scheme, linked to the full URL', () => {
    renderInfo({ website: 'https://repo.example.com/' })
    const link = fact('Website').getByRole('link')

    expect(link).toHaveTextContent(/^repo\.example\.com$/)
    expect(link).toHaveAttribute('href', 'https://repo.example.com/')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('links the latest release by name, followed by its date', () => {
    renderInfo()

    expect(fact('Latest release').getByRole('link', { name: 'Version 2.0' })).toHaveAttribute(
      'href',
      'https://github.com/owner/repo/releases/tag/v2.0.0',
    )
    expect(
      screen.getByText('Latest release', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent(/^Version 2\.0 · Jan 1, 2024$/)
  })

  it('leaves out the release date when GitHub has none', () => {
    renderInfo({ latestRelease: { ...mappedRelease, publishedAt: null } })

    expect(
      screen.getByText('Latest release', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent(/^Version 2\.0$/)
  })

  it('lists the topics', () => {
    renderInfo()

    expect(
      fact('Topics')
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['typescript', 'testing'])
  })

  it.each<[string, Partial<RepositoryInfo>, string[]]>([
    ['no website', { website: null }, ['Latest release', 'Topics']],
    ['no release', { latestRelease: null }, ['Website', 'Topics']],
    ['no topics', { topics: [] }, ['Website', 'Latest release']],
  ])('leaves out the row for %s', (_, overrides, rows) => {
    renderInfo(overrides)

    expect(factLabels()).toEqual(rows)
  })

  it('leaves out the whole list when there is no website, release or topic', () => {
    renderInfo({ website: null, latestRelease: null, topics: [] })

    expect(document.querySelector('dl')).toBeNull()
  })

  it('leaves out the description when there is none', () => {
    const { container } = renderInfo({ description: null })

    expect(container.querySelectorAll('section > p')).toHaveLength(1)
  })

  it('leaves out a count GitHub had no value for, and shows 0', () => {
    renderInfo({ stars: null, forks: 0 })

    expect(screen.queryByText('Stars')).toBeNull()
    expect(tileValue('Forks')).toHaveTextContent(/^0$/)
  })

  // repos.get failed: only the name and link (from the PR) and the release are known.
  it('shows only the name, link and release when the repository details are missing', () => {
    render(<ProjectInfo repository={repositoryFromPrOnly} />)

    expect(screen.getByRole('link', { name: 'owner/repo' })).toBeInTheDocument()
    expect(screen.queryByText('Stars')).toBeNull()
    expect(screen.queryByText('Forks')).toBeNull()
    expect(factLabels()).toEqual(['Latest release'])
  })
})
