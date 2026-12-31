/**
 * CheckKey (D29, design/many-findings.html): the sentence before R02's file blocks. It names the
 * PR as the one making the changes, explains only the signs the rows show, in the order −, +, !,
 * and says the file names open GitHub only when they link there.
 */
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { CheckKind } from '@/types/ui/report'
import { CheckFiles } from '../report/CheckFiles'
import { CheckKey } from '../report/CheckKey'
import { authFinding } from './check-fixtures'

const LEAD = 'Changes this PR makes to authorization: '
const REMOVED = '− a check it removes'
const CHANGED = '+ a check it changes'
const OPENED = '! a decorator it adds that makes a route public'
const LINKED = ' Each file name opens its diff on GitHub.'

const sentence = () => screen.getByText((_, el) => el?.tagName === 'P') as HTMLElement

const renderKey = (kinds: CheckKind[], linked = false) =>
  render(<CheckKey kinds={new Set(kinds)} linked={linked} />)

describe('CheckKey', () => {
  it.each<[CheckKind[], string]>([
    [['removed'], REMOVED],
    [['changed'], CHANGED],
    [['opened'], OPENED],
    [['opened', 'removed'], `${REMOVED}, ${OPENED}`],
    [['opened', 'changed', 'removed'], `${REMOVED}, ${CHANGED}, ${OPENED}`],
  ])('with %j explains only those signs, in the order −, +, !', (kinds, text) => {
    renderKey(kinds)

    expect(sentence().textContent).toBe(`${LEAD}${text}.`)
  })

  it('ends with the GitHub sentence only when the file names link', () => {
    const { unmount } = renderKey(['removed'], true)
    expect(sentence().textContent).toBe(`${LEAD}${REMOVED}.${LINKED}`)
    unmount()

    renderKey(['removed'])
    expect(sentence().textContent).not.toContain('GitHub')
  })

  it.each<[CheckKind, string, string, string]>([
    ['removed', '−', 'bg-diff-removed-bg', 'text-status-removed'],
    ['changed', '+', 'bg-diff-added-bg', 'text-status-added'],
    ['opened', '!', 'bg-diff-warning-bg', 'text-diff-warning'],
  ])('shows the %s sign %j hidden, on its row tint', (kind, mark, tint, color) => {
    renderKey([kind])
    const sign = within(sentence()).getByText(mark)

    expect(sign).toHaveAttribute('aria-hidden', 'true')
    expect(sign).toHaveClass(tint, color)
  })
})

describe('CheckFiles: the sentence before the files', () => {
  it('collects the kinds from every file and comes before the first file', () => {
    const { container } = render(
      <CheckFiles
        findings={[
          authFinding('a.ts', 'changed', 1, 'edit'),
          authFinding('b.ts', 'removed', 2, '@Public()', 'line'),
          authFinding('b.ts', 'changed', 3, 'edit 2'),
        ]}
      />,
    )

    expect(sentence().textContent).toBe(`${LEAD}${CHANGED}, ${OPENED}.`)
    expect(container.firstElementChild?.firstElementChild).toBe(sentence())
  })

  it('has the GitHub sentence with prUrl, even before the links are ready', () => {
    render(
      <CheckFiles
        findings={[authFinding('a.ts', 'removed', 1)]}
        prUrl="https://github.com/o/r/pull/7"
      />,
    )

    expect(sentence().textContent).toBe(`${LEAD}${REMOVED}.${LINKED}`)
  })

  it('has no GitHub sentence without prUrl', () => {
    render(<CheckFiles findings={[authFinding('a.ts', 'removed', 1)]} />)

    expect(sentence().textContent).toBe(`${LEAD}${REMOVED}.`)
  })
})
