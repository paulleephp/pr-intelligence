/**
 * app/components/report/StartCutPath.tsx (S7-T37): a path cut from the start when it doesn't
 * fit, so the file name shows. An rtl box puts the ellipsis on the left, and an ltr <bdi> keeps
 * the path in reading order, punctuation included. happy-dom has no layout or bidi, so these
 * check the markup; how it looks is the user's manual check.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StartCutPath } from '../report/StartCutPath'

const START_CUT = ['[direction:rtl]', 'truncate', 'text-left']
const ABOVE_PHONE = [
  '[overflow-wrap:anywhere]',
  'min-[641px]:truncate',
  'min-[641px]:text-left',
  'min-[641px]:[direction:rtl]',
]

const renderPath = (path: string, wrapOnPhone?: boolean, className?: string) => {
  render(<StartCutPath path={path} wrapOnPhone={wrapOnPhone} className={className} />)
  const box = screen.getByTitle(path)
  return { box, bdi: box.querySelector('bdi') }
}

describe('StartCutPath', () => {
  // banh-mi, #183: leading and trailing punctuation is what rtl would move without the <bdi>.
  it.each([
    '.github/x.ts',
    'app/(auth)/[id]/page.tsx',
    'app/[locale]/(dashboard)/settings/(auth)/session-management/[...slug]/page.tsx',
    'README.md',
  ])('keeps %s in order inside an ltr <bdi>', (path) => {
    const { box, bdi } = renderPath(path)

    expect(box.textContent).toBe(path)
    expect(bdi).toHaveAttribute('dir', 'ltr')
    expect(bdi?.textContent).toBe(path)
    expect(box.children).toHaveLength(1)
  })

  it('may break only after a "/", inside the <bdi>', () => {
    const { bdi } = renderPath('app/(auth)/[id]/page.tsx')

    expect(bdi?.innerHTML).toBe('app/<wbr>(auth)/<wbr>[id]/<wbr>page.tsx')
  })

  it('keeps the full path in the title of the cut box', () => {
    const { box } = renderPath('.github/workflows/ci.yml')

    expect(box.tagName).toBe('SPAN')
    expect(box).toHaveAttribute('title', '.github/workflows/ci.yml')
  })

  it('cuts from the start at every width by default', () => {
    const { box } = renderPath('src/auth/session.ts')

    expect(box).toHaveClass(...START_CUT)
    expect(box).not.toHaveClass('[overflow-wrap:anywhere]')
  })

  it('with wrapOnPhone, wraps on phones and cuts from the start only above 640 px', () => {
    const { box } = renderPath('src/auth/session.ts', true)

    expect(box).toHaveClass(...ABOVE_PHONE)
    for (const name of START_CUT) {
      expect(box).not.toHaveClass(name)
    }
  })

  it('adds the given classes to the cut box', () => {
    const { box } = renderPath('src/auth/session.ts', false, 'font-mono block')

    expect(box).toHaveClass(...START_CUT, 'font-mono', 'block')
  })
})
