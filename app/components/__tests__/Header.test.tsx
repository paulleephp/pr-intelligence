/**
 * Header: the logo and the link to the project (S6-T3); the mark and name link home (S7.2-T10, D26).
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Header } from '../Header'

const MARK = '/images/logos/mark.svg'

describe('Header', () => {
  // The name is right next to the mark, so the image has an empty alt and no role.
  it('shows the mark and the name', () => {
    const { container } = render(<Header />)
    const mark = container.querySelector('img')

    expect(mark).toHaveAttribute('src', MARK)
    expect(mark).toHaveAttribute('alt', '')
    expect(screen.getByText('PR Intelligence')).toBeInTheDocument()
  })

  // User, 2026-12-04: "we don't really have a dashboard", so its link went. D26 adds the home link.
  it('has two links: home, then the project on GitHub', () => {
    render(<Header />)

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/',
      'https://github.com/paulleephp/pr-intelligence',
    ])
  })

  // D26: one link for the mark and the name, named by the name; the mark adds nothing to it.
  it('links the mark and the name home, named "PR Intelligence"', () => {
    render(<Header />)
    const home = screen.getByRole('link', { name: 'PR Intelligence' })

    expect(home).toHaveAttribute('href', '/')
    expect(home).not.toHaveAttribute('target')
    expect(within(home).getByText('PR Intelligence')).toBeInTheDocument()
    expect(home.querySelector('img')).toHaveAttribute('alt', '')
  })

  it('keeps the tagline out of the home link', () => {
    render(<Header />)
    const tagline = screen.getByText('GitHub PR Analysis Tool')

    expect(tagline.closest('a')).toBeNull()
    expect(screen.getByRole('link', { name: 'PR Intelligence' })).not.toHaveTextContent('GitHub')
  })

  it('links to the project on GitHub in a new tab', () => {
    render(<Header />)
    const link = screen.getByRole('link', { name: /GitHub/ })

    expect(link).toHaveTextContent('GitHub')
    expect(link).toHaveAttribute('href', 'https://github.com/paulleephp/pr-intelligence')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  // index.html links the tab icon, /icon.svg, from public/.
  it.each([
    ['the mark', `public${MARK}`],
    ['the tab icon', 'public/icon.svg'],
  ])('has the file for %s: %s', (_, file) => {
    expect(existsSync(join(process.cwd(), file))).toBe(true)
  })
})
