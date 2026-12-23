/**
 * Header: the logo and the link to the project (S6-T3).
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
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

  // User, 2026-12-04: "we don't really have a dashboard", so its link went.
  it('has one link, to the project on GitHub, in a new tab', () => {
    render(<Header />)
    const link = screen.getByRole('link') // fails on a second link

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
