/**
 * app/components/_lib/project.ts (S7-T9): what Project info shows, with the fields GitHub has no
 * value for left out.
 */
import { describe, expect, it } from 'vitest'
import { mappedRelease, mappedRepository } from '@/lib/__tests__/fixtures/github-repository'
import type { RepositoryInfo } from '@/lib/types/github/repository'
import { buildProjectFacts, describeWebsite } from '../_lib/project'

const facts = (overrides: Partial<RepositoryInfo> = {}) =>
  buildProjectFacts({ ...mappedRepository, ...overrides })

describe('describeWebsite', () => {
  it.each([
    ['https://acme.dev/', 'acme.dev'],
    ['http://acme.dev', 'acme.dev'],
    ['HTTPS://acme.dev/docs/', 'acme.dev/docs'],
    ['https://acme.dev/docs', 'acme.dev/docs'],
    // Only one trailing slash goes, and a slash inside the path stays.
    ['https://acme.dev//', 'acme.dev/'],
  ])('shows %j as %j', (url, text) => {
    expect(describeWebsite(url)).toBe(text)
  })
})

describe('buildProjectFacts', () => {
  it('keeps every field of a full repository', () => {
    expect(facts()).toEqual({
      counts: [
        { label: 'Stars', value: 1234 },
        { label: 'Forks', value: 56 },
      ],
      website: { url: 'https://repo.example.com', text: 'repo.example.com' },
      release: {
        url: 'https://github.com/owner/repo/releases/tag/v2.0.0',
        name: 'Version 2.0',
        date: 'Jan 1, 2024',
      },
      topics: ['typescript', 'testing'],
    })
  })

  it.each<[string, Partial<RepositoryInfo>, string[]]>([
    ['no stars', { stars: null }, ['Forks']],
    ['no forks', { forks: null }, ['Stars']],
    ['neither', { stars: null, forks: null }, []],
    ['0 of each, which are kept', { stars: 0, forks: 0 }, ['Stars', 'Forks']],
  ])('counts with %s', (_, overrides, labels) => {
    expect(facts(overrides).counts.map((count) => count.label)).toEqual(labels)
  })

  it.each<[string, Partial<RepositoryInfo>]>([
    ['null', { website: null }],
    ['empty', { website: '' }],
  ])('has no website when it is %s', (_, overrides) => {
    expect(facts(overrides).website).toBeNull()
  })

  it('has no release when GitHub has none', () => {
    expect(facts({ latestRelease: null }).release).toBeNull()
  })

  it.each([null, 'not a date'])(
    'gives the release no date when publishedAt is %j',
    (publishedAt) => {
      const latestRelease = { ...mappedRelease, publishedAt }

      expect(facts({ latestRelease }).release).toEqual(
        expect.objectContaining({ name: 'Version 2.0', date: null }),
      )
    },
  )

  it('keeps an empty topic list empty', () => {
    expect(facts({ topics: [] }).topics).toEqual([])
  })
})
