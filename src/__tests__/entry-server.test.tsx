/**
 * The prerendered pages (S7-T15). scripts/prerender.mts puts render(page) into index.html's empty
 * root, so the first screen arrives as HTML, before any JavaScript runs.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RULES_URL } from '@/app/components/_lib/repo'
import { PAGES, render } from '../entry-server'

// The slot scripts/prerender.mts fills; the build fails without it.
const SLOT = '<div id="root" class="flex min-h-full flex-1 flex-col"><!--app--></div>'

/** A prerendered page as a DOM, to query it like the browser's first screen. */
const parse = (html: string): HTMLElement => {
  const root = document.createElement('div')
  root.innerHTML = html
  return root
}

// D31's copy, word for word (the user's).
const WHY_POINTS = [
  'Same PR, same findings.',
  'Nothing to install.',
  'Nothing goes to an AI unless you choose to ask Claude.',
  'Rules tied to OWASP categories.',
]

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

  // S8-D1 (D31): static markup, so it's in the HTML before any JavaScript runs.
  it('renders "Why PR Intelligence" on the home page with its four points', () => {
    const page = parse(render('home'))
    const heading = [...page.querySelectorAll('h2')].find(
      (h2) => h2.textContent === 'Why PR Intelligence',
    )
    const section = heading?.closest('section')
    const points = [...(section?.querySelectorAll('ul > li') ?? [])]

    expect(points.map((li) => li.querySelector('h3')?.textContent)).toEqual(WHY_POINTS)
    for (const point of points) {
      expect(point.querySelector('h3 + p')?.textContent).toBeTruthy()
    }
  })

  // D31's order: after the hero, before the sample analysis and "How it works".
  it('puts "Why PR Intelligence" before "Sample analysis" and "How it works"', () => {
    const h2s = [...parse(render('home')).querySelectorAll('h2')].map((h2) => h2.textContent)
    const at = (name: string) => h2s.indexOf(name)

    expect(at('Why PR Intelligence')).toBeGreaterThan(-1)
    expect(at('Why PR Intelligence')).toBeLessThan(at('Sample analysis'))
    expect(at('Sample analysis')).toBeLessThan(at('How it works'))
  })

  it('links "See the rules" to RULES.md in a new tab, and says so', () => {
    const link = [...parse(render('home')).querySelectorAll('a')].find((a) =>
      a.textContent?.includes('See the rules'),
    )

    expect(link?.getAttribute('href')).toBe(RULES_URL)
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toBe('noopener')
    expect(link?.querySelector('img')?.getAttribute('alt')).toBe('(opens in a new tab)')
    expect(link?.closest('li')?.querySelector('h3')?.textContent).toBe(WHY_POINTS[3])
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
