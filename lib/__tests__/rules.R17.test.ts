/**
 * R17 - CORS open to every site with credentials (S8-C2; medium, the user, 2026-12-26): any origin with credentials on in
 * the same cors() options (one line, or the added lines up to its `})`, at most 20 below), or
 * Access-Control-Allow-Origin set from the request's Origin header. One finding per file.
 * Code: findOpenCors in lib/diff/cors.ts, regexes in lib/diff/regex/cors.ts.
 */
import { describe, expect, it } from 'vitest'
import { analyzeDiff } from '@/lib/diff/core'
import { analyzedRuleIds, codeRuleIds, file, getCodeReportForPatch } from './fixtures/rules'

const added = (...lines: string[]) => lines.map((line) => `+${line}`).join('\n')
const cors = (patch: string) => getCodeReportForPatch(patch).openCors
const flags = (patch: string) => codeRuleIds(patch).includes('R17')

/** A multi-line cors() call with `filler` option lines between origin and credentials. */
const multiLine = (filler: number) =>
  added(
    'app.use(cors({',
    '  origin: true,',
    ...Array.from({ length: filler }, (_, i) => `  maxAge${i}: 1,`),
    '  credentials: true,',
    '}))',
  )

describe('R17 - any origin with credentials', () => {
  it.each([
    "app.use(cors({ origin: '*', credentials: true }))",
    'app.use(cors({ origin: true, credentials: true }))',
    'cors({ "origin": "*", "credentials": true })',
    "const corsOptions = { origin: '*', credentials: true }",
  ])('flags one line: %s', (line) => {
    expect(cors(added(line))).toMatchObject({ ruleId: 'R17', severity: 'medium', line: 1 })
  })

  it('flags a cors() call over several lines, at the cors( line', () => {
    expect(cors(`+x()\n${multiLine(0)}`)).toMatchObject({
      line: 2,
      message:
        'CORS open to every site with credentials in src/a.ts: "cors({ origin: true, credentials: true })"',
      evidence: 'app.use(cors({',
    })
  })

  it('reads options up to 20 lines below the cors( line, not 21', () => {
    expect(flags(multiLine(18))).toBe(true)
    expect(flags(multiLine(19))).toBe(false)
  })

  it.each([
    ["origin '*' without credentials", "app.use(cors({ origin: '*' }))"],
    ['a fixed origin', "app.use(cors({ origin: 'https://app.example.com', credentials: true }))"],
    ['an allow-list', 'app.use(cors({ origin: allowedOrigins, credentials: true }))'],
    ['credentials false', "app.use(cors({ origin: '*', credentials: false }))"],
    ["credentials 'include'", "app.use(cors({ origin: '*', credentials: 'include' }))"],
    ['a name that starts with true', 'app.use(cors({ origin: trueOrigin, credentials: true }))'],
  ])('does not flag %s', (_, line) => {
    expect(flags(added(line))).toBe(false)
  })

  it('does not join credentials in another call to origin: true elsewhere', () => {
    expect(flags(added('const o = { origin: true }', 'fetch(url, { credentials: true })'))).toBe(
      false,
    )
  })

  it('stops at the call’s `})`', () => {
    expect(flags(added('app.use(cors({ origin: true }))', 'const o = { credentials: true }'))).toBe(
      false,
    )
  })

  it('stops at a line that is not the next one in the new file', () => {
    const patch = [
      '+app.use(cors({',
      '+  origin: true,',
      '@@ -40 +40,2 @@',
      '+  credentials: true,',
      '+}))',
    ]

    expect(flags(patch.join('\n'))).toBe(false)
  })

  it('does not read on below cors() with its options in a variable', () => {
    const patch = added(
      'app.use(cors(corsOptions))',
      'const x = { origin: true }',
      'fetch(u, { credentials: true })',
    )

    expect(flags(patch)).toBe(false)
  })

  // KNOWN GAP (KNOWN-LIMITATIONS): the options are read on only when `{` opens on the cors( line.
  it.fails('flags cors( with its `{` on the next line', () => {
    expect(
      flags(added('app.use(cors(', '  {', "    origin: '*',", '    credentials: true,', '  }))')),
    ).toBe(true)
  })

  // KNOWN GAP (KNOWN-LIMITATIONS): only added lines are read, so an origin changed to '*' in a
  // call whose credentials: true is unchanged is missed.
  it.fails('flags an origin changed to * beside unchanged credentials', () => {
    expect(
      flags(['+app.use(cors({', "+  origin: '*',", '   credentials: true,', ' }))'].join('\n')),
    ).toBe(true)
  })
})

describe('R17 - the request Origin echoed back', () => {
  it.each([
    "res.setHeader('Access-Control-Allow-Origin', req.headers.origin)",
    "res.setHeader('access-control-allow-origin', req.headers['origin'])",
    "res.setHeader('Access-Control-Allow-Origin', req.headers?.origin)",
    "headers.set('Access-Control-Allow-Origin', request.headers.get('origin') ?? '*')",
    "res.set({ 'Access-Control-Allow-Origin': req.header('Origin') })",
  ])('flags %s', (line) => {
    expect(cors(added(line))).toMatchObject({ ruleId: 'R17', line: 1 })
  })

  it.each([
    "res.setHeader('Access-Control-Allow-Origin', config.appUrl)",
    "res.setHeader('Access-Control-Allow-Origin', '*')",
    "res.setHeader('Access-Control-Allow-Origin', origin); log(req.headers.origin)",
  ])('does not flag %s', (line) => {
    expect(flags(added(line))).toBe(false)
  })

  it.each([
    "res.setHeader('Access-Control-Allow-Origin', allowed.includes(req.headers.origin) ? req.headers.origin : '')",
    "if (ALLOWED.has(req.headers.origin)) res.setHeader('Access-Control-Allow-Origin', req.headers.origin)",
    "res.setHeader('Access-Control-Allow-Origin', list.indexOf(req.headers.origin) >= 0 ? req.headers.origin : '')",
    "if (/\\.example\\.com$/.test(req.headers.origin)) res.setHeader('Access-Control-Allow-Origin', req.headers.origin)",
  ])('does not flag an Origin checked against a list on the same line: %s', (line) => {
    expect(flags(added(line))).toBe(false)
  })

  // KNOWN GAP (KNOWN-LIMITATIONS): only a check on the same line counts.
  it.fails('does not flag an Origin checked on the line before', () => {
    const patch = added(
      'if (!ALLOWED.has(req.headers.origin)) return',
      "res.setHeader('Access-Control-Allow-Origin', req.headers.origin)",
    )

    expect(flags(patch)).toBe(false)
  })

  // KNOWN GAP (KNOWN-LIMITATIONS): any .includes( / .has( / .indexOf( / .test( on the line counts
  // as a check, even one that isn't on the Origin.
  it.fails('flags an echo beside an unrelated .includes(', () => {
    const line =
      "res.setHeader('Access-Control-Allow-Origin', req.headers.origin); if (path.includes('/api')) next()"

    expect(flags(added(line))).toBe(true)
  })

  it('quotes the header through the Origin read', () => {
    expect(
      cors(added("res.setHeader('Access-Control-Allow-Origin', req.headers.origin);"))?.message,
    ).toBe(
      'CORS open to every site with credentials in src/a.ts: "Access-Control-Allow-Origin\', req.headers.origin"',
    )
  })
})

describe('R17 - findings', () => {
  it('gives one finding per file, at the first', () => {
    const patch = added(
      'x()',
      "res.setHeader('Access-Control-Allow-Origin', req.headers.origin)",
      "app.use(cors({ origin: '*', credentials: true }))",
    )

    expect(cors(patch)?.line).toBe(2)
    expect(codeRuleIds(patch).filter((id) => id === 'R17')).toHaveLength(1)
  })

  it('ignores removed and context lines', () => {
    const patch =
      "-app.use(cors({ origin: '*', credentials: true }))\n res.setHeader('Access-Control-Allow-Origin', req.headers.origin)"

    expect(flags(patch)).toBe(false)
  })

  it('scans JS/TS files only', () => {
    const patch = "@@ -1 +1 @@\n+app.use(cors({ origin: '*', credentials: true }))"

    expect(analyzedRuleIds('src/server.ts', patch)).toContain('R17')
    expect(analyzedRuleIds('app/server.py', patch)).not.toContain('R17')
  })

  it('counts in the aggregate as one medium finding, with its condition', () => {
    const { aggregate } = analyzeDiff([
      file({
        filename: 'src/a.ts',
        patch:
          "@@ -1 +1,2 @@\n+cors({ origin: '*', credentials: true })\n+cors({ origin: true, credentials: true })",
      }),
    ])

    expect(aggregate.ruleCounts).toMatchObject([{ ruleId: 'R17', severity: 'medium', count: 1 }])
    expect(aggregate.overallSeverity).toBe('medium')
  })
})
