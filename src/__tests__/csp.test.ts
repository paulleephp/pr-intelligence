/**
 * The Content-Security-Policy that deploy/Caddyfile sets on every response, and the pages' side of
 * it: no inline script. src/__tests__/zod-jitless.test.ts covers Zod, which the policy's block on
 * `Function` would otherwise trip.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { PageName } from '../App'
import { PAGES, render } from '../entry-server'

const readRepoFile = (path: string): string => readFileSync(join(process.cwd(), path), 'utf8')

const HEADER = 'Content-Security-Policy'

/** The Caddyfile's lines that set the CSP header, comments left out. */
const getCspLines = (): string[] => {
  const lines = readRepoFile('deploy/Caddyfile').split('\n')
  const settings = lines.filter((line) => !line.trim().startsWith('#'))

  return settings.filter((line) => line.includes(HEADER))
}

/** The policy's directives, each with its sources. */
const getPolicy = (): Record<string, string[]> => {
  const [line] = getCspLines()
  const value = line.slice(line.indexOf('"') + 1, line.lastIndexOf('"'))
  const directives = value.split(';').map((directive) => directive.trim().split(/\s+/))

  return Object.fromEntries(directives.map(([name, ...sources]) => [name, sources]))
}

const EXPECTED_POLICY = {
  'default-src': [`'self'`],
  'script-src': [`'self'`],
  'connect-src': [`'self'`],
  'img-src': [`'self'`, 'data:', 'https://avatars.githubusercontent.com'],
  'style-src': [`'self'`],
  'style-src-attr': [`'unsafe-inline'`],
  'font-src': [`'self'`],
  'object-src': [`'none'`],
  'base-uri': [`'none'`],
  'form-action': [`'self'`],
  'frame-ancestors': [`'none'`],
}

describe('the Caddyfile CSP', () => {
  it('is set once', () => {
    expect(getCspLines()).toHaveLength(1)
  })

  it('is the full policy', () => {
    expect(getPolicy()).toEqual(EXPECTED_POLICY)
  })

  it(`allows no 'unsafe-eval', and 'unsafe-inline' only in style attributes`, () => {
    const policy = Object.entries(getPolicy())
    const withUnsafeInline = policy.filter(([, sources]) => sources.includes(`'unsafe-inline'`))
    const withUnsafeEval = policy.filter(([, sources]) => sources.includes(`'unsafe-eval'`))

    expect(withUnsafeInline.map(([name]) => name)).toEqual(['style-src-attr'])
    expect(withUnsafeEval).toEqual([])
  })
})

/** Each `<script>` tag's attributes, as written. */
const getScriptTags = (html: string): string[] =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([, attributes, body]) => {
    expect(body.trim()).toBe('')

    return attributes
  })

// An event-handler attribute (`onclick="…"`) is inline script too.
const EVENT_ATTRIBUTE = /<[^>]+\son[a-z]+\s*=/i

describe('the pages have no inline script', () => {
  it('index.html loads its one script from a file', () => {
    const template = readRepoFile('index.html')

    expect(getScriptTags(template)).toEqual([` type="module" src="/src/main.tsx"`])
    expect(template).not.toMatch(EVENT_ATTRIBUTE)
  })

  it.each(Object.keys(PAGES) as PageName[])(
    'the prerendered %s page has no script and no event attribute',
    (page) => {
      const html = render(page)

      expect(getScriptTags(html)).toEqual([])
      expect(html).not.toMatch(EVENT_ATTRIBUTE)
    },
  )
})
