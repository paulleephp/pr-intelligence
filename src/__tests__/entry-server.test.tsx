/**
 * The prerendered pages (S7-T15). scripts/prerender.mts puts render(page) into index.html's empty
 * root, so the first screen arrives as HTML, before any JavaScript runs.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PAGES, render } from '../entry-server'

// The slot scripts/prerender.mts fills; the build fails without it.
const SLOT = '<div id="root" class="flex min-h-full flex-1 flex-col"><!--app--></div>'

describe('prerendered pages', () => {
  it('index.html has the empty root the prerender fills', () => {
    const template = readFileSync(join(process.cwd(), 'index.html'), 'utf8')

    expect(template).toContain(SLOT)
  })

  it('renders the hero on the home page: heading, lede and the PR form', () => {
    const html = render('home')

    expect(html).toMatch(/<h1[^>]*>Analyze GitHub Pull Requests<\/h1>/)
    expect(html).toContain('Automate PR review investigation.')
    expect(html).toMatch(/<form[\s>]/)
    expect(html).toMatch(/<input[^>]*type="url"/)
  })

  // S7.2-T11: React preloads each eager image in the prerendered HTML. Phones hide four of the
  // drawings, so only the header's mark and the printer are preloaded.
  it('preloads only the mark and the printer on the home page', () => {
    const imagePreloads = (render('home').match(/<link[^>]*>/g) ?? [])
      .filter((tag) => tag.includes('rel="preload"') && tag.includes('as="image"'))
      .map((tag) => tag.match(/href="([^"]+)"/)?.[1])

    expect(imagePreloads.sort()).toEqual([
      '/images/illustrations/line-printer.svg',
      '/images/logos/mark.svg',
    ])
  })

  // User, 2026-12-23: no link back on the 404 page.
  it('renders the 404 page with its heading and no link back', () => {
    const html = render('404')

    expect(html).toMatch(/<h1[^>]*>Page not found<\/h1>/)
    expect(html).not.toContain('Analyze a pull request')
  })

  // User, 2026-12-23: "404" sits above the heading.
  it('shows "404" above the 404 page heading', () => {
    const html = render('404')
    const code = html.search(/<p[^>]*>404<\/p>/)

    expect(code).toBeGreaterThan(-1)
    expect(code).toBeLessThan(html.indexOf('<h1'))
  })

  it.each(Object.keys(PAGES) as (keyof typeof PAGES)[])(
    'renders the %s page with the header',
    (page) => {
      expect(render(page)).toContain('PR Intelligence')
    },
  )
})
