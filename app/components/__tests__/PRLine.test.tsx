/**
 * app/components/PRLine.tsx: the line that names the PR after a submit (D13). Its behaviour in
 * the page: PRAnalyzer.after-submit.test.tsx. Here, only the "Analyze another PR" button's place.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PRLine } from '../PRLine'

const URL = 'https://github.com/acme/shop/pull/42'

describe('PRLine', () => {
  // S7-T37: on the right even when the row wraps (768 px). happy-dom has no layout, so the
  // class stands in; the look is the user's manual check.
  it('puts "Analyze another PR" on the right with ml-auto', () => {
    render(<PRLine url={URL} complete onAnalyzeAnother={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Analyze another PR' })).toHaveClass('ml-auto')
  })

  it('has no button while the analysis is running', () => {
    render(<PRLine url={URL} complete={false} onAnalyzeAnother={vi.fn()} />)

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByText('acme/shop #42')).toBeInTheDocument()
  })
})
