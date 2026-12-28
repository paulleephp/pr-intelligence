/**
 * "Ask Claude" (S7-T1, S7-T5): what must never reach the prompt. A file with an R03 finding sends
 * nothing, not even its name; test files never go; a possible secret drops the finding, the
 * description or the other file's context, never redacted; GitHub's hunk-header context never
 * goes. Each is checked whole-patch (a small PR) and as snippets (BIG_FILE makes a PR big).
 */
import { describe, expect, it } from 'vitest'
import { FINDING_ELIGIBILITY } from '@/lib/llm/eligibility'
import {
  AUTH_LINE,
  added,
  ask,
  BIG_FILE,
  file,
  finding,
  outcomes,
  plain,
  promptOf,
  requestOf,
  SECRET_LINE,
} from './fixtures/ask-claude'
import { FAKE } from './fixtures/rules'

const REDIRECT = file('src/redirect.ts', added(['window.location.href = next']))
const SENT_FINDING = finding('R09', 'src/redirect.ts', 1)

const MODES = [
  ['whole patch', []],
  ['snippets', [BIG_FILE]],
] as const

describe.each(MODES)('Ask Claude never sends, as %s', (mode, padding) => {
  const build = (...files: ReturnType<typeof file>[]) => [REDIRECT, ...files, ...padding]

  it('checks the mode it says', () => {
    const request = requestOf(ask(build(), [SENT_FINDING]))

    expect(request.wholePatch === true).toBe(mode === 'whole patch')
  })

  it('anything from a file with an R03 finding, not even its name', () => {
    const keys = file('src/keys.ts', added([SECRET_LINE, 'window.location = to', AUTH_LINE]))
    const result = ask(build(keys), [
      SENT_FINDING,
      finding('R03', 'src/keys.ts', 1),
      finding('R09', 'src/keys.ts', 2),
    ])
    const prompt = promptOf(result)

    expect(outcomes(result)).toEqual({
      'R09:src/redirect.ts': 'sent',
      'R03:src/keys.ts': 'excluded-security',
      'R09:src/keys.ts': 'excluded-file',
    })
    expect(result.findings[2].reason).toBe(FINDING_ELIGIBILITY.secretsFile.reason)
    expect(prompt).not.toContain('keys.ts')
    expect(prompt).not.toContain(FAKE.awsAccessKey)
    expect(prompt).not.toContain('window.location = to')
    expect(prompt).not.toContain('Authorize')
  })

  it.each(['src/redirect.test.ts', 'src/__tests__/redirect.ts', 'fixtures/redirect.ts'])(
    'anything from the test file %s',
    (testFile) => {
      const tests = file(testFile, added(['window.location.href = spec', AUTH_LINE]))
      const result = ask(build(tests), [SENT_FINDING, finding('R09', testFile, 1)])
      const prompt = promptOf(result)

      expect(outcomes(result)[`R09:${testFile}`]).toBe('excluded-test')
      expect(prompt).not.toContain(testFile)
      expect(prompt).not.toContain('spec')
      expect(prompt).not.toContain('Authorize')
    },
  )

  it("the source line GitHub puts after a hunk header's line numbers", () => {
    const marker = "const KEY = 'header-context-marker'"
    const flagged = file('src/redirect.ts', added(['window.location.href = next'], marker))
    const other = file('src/policy.ts', added([AUTH_LINE], marker))
    const request = requestOf(ask([flagged, other, ...padding], [SENT_FINDING]))
    const snippets = request.snippets.map((s) => s.text).join('\n')

    expect(snippets).toContain('@@ -0,0 +1,1 @@')
    expect(JSON.stringify(request)).not.toContain('header-context-marker')
    if (mode === 'snippets') expect(request.otherFiles?.[0].text).toContain('@@ -0,0 +1,1 @@')
  })
})

describe('Ask Claude drops what may hold a secret', () => {
  it('drops a finding whose window has a secret in a comment line', () => {
    const patch = added(['window.location.href = next', `// was ${FAKE.ghp}`])
    const result = ask([file('src/redirect.ts', patch)], [SENT_FINDING])

    expect(result.findings[0]).toMatchObject(FINDING_ELIGIBILITY.possibleSecret)
    expect(result).toMatchObject({ reason: 'nothing-eligible' })
  })

  // A window reaches the next hunk and at least 5 diff lines across hunks; the hunk after a
  // 10-line one is out of reach.
  it('sends a finding whose secret is in a far-off hunk, as snippets without it', () => {
    const patch = [
      added(['window.location.href = next']),
      `@@ -100,0 +100,10 @@\n${plain('gap', 10)
        .map((l) => `+${l}`)
        .join('\n')}`,
      `@@ -200,0 +300,1 @@\n+// ${FAKE.ghp}`,
    ].join('\n')
    const result = ask([file('src/redirect.ts', patch)], [SENT_FINDING])

    expect(outcomes(result)['R09:src/redirect.ts']).toBe('sent')
    expect(requestOf(result).wholePatch).toBeUndefined()
    expect(promptOf(result)).toContain('gap9')
    expect(promptOf(result)).not.toContain(FAKE.ghp)
  })

  it.each([
    ['a key past character 300', `const pad = '${'x'.repeat(300)}' + '${FAKE.ghp}'`],
    ['a 301-character line', `// ${'x'.repeat(298)}`],
  ])('drops a finding with %s in its window, with its own reason', (_, longLine) => {
    expect(longLine.length).toBeGreaterThan(300)
    const patch = added(['window.location.href = next', longLine])
    const result = ask([file('src/redirect.ts', patch)], [SENT_FINDING])

    expect(result.findings[0]).toMatchObject(FINDING_ELIGIBILITY.longLine)
    expect(FINDING_ELIGIBILITY.longLine.reason).not.toBe(FINDING_ELIGIBILITY.possibleSecret.reason)
  })

  it('sends a finding whose window has a line of exactly 300 characters', () => {
    const line = `// ${'x'.repeat(297)}`
    const result = ask(
      [file('src/redirect.ts', added(['window.location.href = next', line]))],
      [SENT_FINDING],
    )

    expect(line).toHaveLength(300)
    expect(outcomes(result)['R09:src/redirect.ts']).toBe('sent')
  })

  it('keeps a PR off the whole patch when another file has a long line, and leaves it out', () => {
    const long = `const pad = '${'y'.repeat(320)}'`
    const result = ask([REDIRECT, file('src/other.ts', added([long]))], [SENT_FINDING])

    expect(requestOf(result).wholePatch).toBeUndefined()
    expect(promptOf(result)).not.toContain('y'.repeat(320))
  })

  it("leaves out another file's context when it has a secret, and keeps the rest", () => {
    const leaky = file('src/leaky.ts', added([AUTH_LINE, SECRET_LINE]))
    const clean = file('src/policy.ts', added([AUTH_LINE]))
    const result = ask([REDIRECT, leaky, clean, BIG_FILE], [SENT_FINDING])
    const { otherFiles = [] } = requestOf(result)

    expect(otherFiles.map((o) => o.file)).toEqual(['src/policy.ts'])
    expect(promptOf(result)).not.toContain(FAKE.awsAccessKey)
  })

  it('drops a description that may hold a secret, and keeps the title', () => {
    const result = ask([REDIRECT], [SENT_FINDING], { body: `Rotated ${FAKE.stripeLive} today` })

    expect(requestOf(result).pr).toEqual({ title: 'Tidy up redirects' })
    expect(promptOf(result)).not.toContain(FAKE.stripeLive)
  })

  it('drops a title that may hold a secret, and keeps the description', () => {
    const result = ask([REDIRECT], [SENT_FINDING], { title: `Use ${FAKE.ghp}`, body: 'Why' })

    expect(requestOf(result).pr).toEqual({ description: 'Why' })
  })

  it('cuts the description to 1,000 characters before scanning it', () => {
    const lines = `${'d'.repeat(49)}\n`.repeat(20)
    const { pr } = requestOf(ask([REDIRECT], [SENT_FINDING], { body: `${lines}${FAKE.ghp}` }))

    expect(lines).toHaveLength(1_000)
    expect(pr.description).toBe(lines)
  })

  // The scan reads 300 characters of a line, so a longer one counts as a possible secret.
  it('drops a description with a line over 300 characters', () => {
    const { pr } = requestOf(ask([REDIRECT], [SENT_FINDING], { body: 'e'.repeat(301) }))

    expect(pr).toEqual({ title: 'Tidy up redirects' })
  })

  it.each([null, '', '  \n '])('leaves out an empty description (%j)', (body) => {
    expect(requestOf(ask([REDIRECT], [SENT_FINDING], { body })).pr).toEqual({
      title: 'Tidy up redirects',
    })
  })

  it("never names the rule, its message or the finding's severity", () => {
    const prompt = promptOf(ask([REDIRECT], [SENT_FINDING]))

    expect(prompt).not.toContain('R09')
    expect(prompt).not.toContain('never sent')
    expect(prompt).not.toMatch(/"severity"|"high"/)
    expect(requestOf(ask([REDIRECT], [SENT_FINDING])).areas[0].area).toBe(
      'redirects and navigation',
    )
  })

  it('a large PR sends no plain line from outside the windows', () => {
    const lines = ['window.location.href = next', ...plain('far', 60)]
    const prompt = promptOf(ask([file('src/redirect.ts', added(lines)), BIG_FILE], [SENT_FINDING]))

    expect(prompt).toContain('far0')
    expect(prompt).not.toContain('far59')
    expect(prompt).not.toContain('big0 = 0')
  })
})
