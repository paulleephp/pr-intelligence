/**
 * Backtracking guard (S7-T21): every regex the rules export, run against long attack strings at
 * the length the app really gives it, must finish within a time limit. analyzeDiff runs
 * synchronously, so one regex that backtracks badly would hold up every other request.
 *
 * The regexes are collected from the modules under lib/diff, so new ones are covered without
 * editing this file. Each is run on the input it really gets:
 * - R03 secret regexes: the first SECRET_SCAN_LINE_LIMIT (300) characters of a line, as is and
 *   after splitCamelCase.
 * - Path regexes (R01, R05, R08, TEST_FILE_PATTERNS, files-to-review, blast radius): paths of
 *   up to PATH_LENGTH, as given, with a leading `/`, and lowercased.
 * - Any other regex: a whole added line of LINE_LENGTH.
 * The inputs: fixtures/regex-attacks.ts. A regex that backtracks exponentially makes the test hang
 * rather than fail (a running regex can't be stopped), which CI's own time limit still catches.
 */
import { describe, expect, it } from 'vitest'
import { SECRET_SCAN_LINE_LIMIT } from '@/lib/diff/constants/secret/line-filters'
import { GENERIC_SECRET_RULE } from '@/lib/diff/constants/secret/rule-builders'
import { SECRET_VALUE_RULES } from '@/lib/diff/constants/secret/rules'
import { analyzeDiff, summarizePr } from '@/lib/diff/core'
import {
  FIXTURE_FOLDER,
  TEST_FILE_NAME,
  TEST_FOLDER,
  TOOL_CONFIG_FILE,
} from '@/lib/diff/regex/file-kind'
import { HUNK_RANGE } from '@/lib/diff/regex/patch'
import { AUTH_PATHS, SECURITY_PATHS } from '@/lib/diff/regex/paths'
import { ASSIGNED_NAME, ASSIGNMENT, SLACK_TOKEN_NAME } from '@/lib/diff/regex/secret/names'
import { splitCamelCase } from '@/lib/diff/util/split-camel-case'
import type { ChangedFile } from '@/lib/types/pr/metadata'
import { type AttackParts, buildAttack, CHECKER_ATTACKS, LONG_RUNS } from './fixtures/regex-attacks'

const LINE_LENGTH = 10_000
/** Git allows longer paths, but GitHub repositories rarely have them. */
const PATH_LENGTH = 4_000
/**
 * All inputs together take well under 10 ms per regex on a Mac. A polynomial regex left without
 * a length limit takes seconds on these lengths; an exponential one never finishes.
 */
const LIMIT_MS = 250

/**
 * Pieces that only ever run inside a larger regex, never on a line alone. ASSIGNMENT alone
 * backtracks cubically on runs of whitespace (~4 ms per 300-character line); inside ASSIGNED_NAME
 * and SECRET_NAME it comes after a name, and those are timed here like any other.
 */
const PIECES_ONLY: ReadonlySet<RegExp> = new Set([ASSIGNMENT])

const ATTACKS: readonly (readonly [string, AttackParts])[] = [...CHECKER_ATTACKS, ...LONG_RUNS]

type InputKind = 'secret line' | 'path' | 'line'

const PATH_MODULES = [
  'regex/paths.ts',
  'regex/file-kind.ts',
  'regex/blast-radius.ts',
  'regex/file.ts',
  'regex/mode-change.ts',
  'regex/review-size.ts',
]
const SECRET_FOLDERS = ['regex/secret/', 'constants/secret/']

const kindOf = (module: string): InputKind => {
  if (SECRET_FOLDERS.some((folder) => module.includes(folder))) return 'secret line'
  return PATH_MODULES.some((path) => module.endsWith(path)) ? 'path' : 'line'
}

const secretLine = (parts: AttackParts) => {
  const line = buildAttack(parts, SECRET_SCAN_LINE_LIMIT).slice(0, SECRET_SCAN_LINE_LIMIT)
  return [line, splitCamelCase(line)]
}

const path = (parts: AttackParts) => {
  const given = buildAttack(parts, PATH_LENGTH - 1)
  return [given, `/${given}`, `/${given.toLowerCase()}`]
}

const INPUTS: Record<InputKind, string[]> = {
  'secret line': ATTACKS.flatMap(([, parts]) => secretLine(parts)),
  path: ATTACKS.flatMap(([, parts]) => path(parts)),
  line: ATTACKS.map(([, parts]) => buildAttack(parts, LINE_LENGTH)),
}

type Found = { name: string; regex: RegExp; kind: InputKind }

/** Every RegExp in a module's exports, in arrays and objects too (secret rules keep theirs in `regex`). */
const collect = (module: string, value: unknown, name: string, found: Found[], depth = 0) => {
  if (value instanceof RegExp) {
    found.push({ name, regex: value, kind: kindOf(module) })
  } else if (depth < 4 && value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      const label = (item as { name?: unknown })?.name
      collect(module, item, `${name}.${typeof label === 'string' ? label : key}`, found, depth + 1)
    }
  }
}

const MODULES = import.meta.glob<Record<string, unknown>>(['../diff/**/*.ts', '!**/__tests__/**'], {
  eager: true,
})

const FOUND: Found[] = Object.entries(MODULES)
  .flatMap(([module, exports]) => {
    const found: Found[] = []
    const short = module.replace('../diff/', '')
    for (const [name, value] of Object.entries(exports))
      collect(module, value, `${short} ${name}`, found)
    return found
  })
  .filter(({ regex }) => !PIECES_ONLY.has(regex))

/** Total time for one regex over every input of its kind. */
const timeOver = (regex: RegExp, inputs: readonly string[]): number => {
  const copy = new RegExp(regex.source, regex.flags)
  const start = performance.now()
  for (const input of inputs) {
    copy.lastIndex = 0
    copy.test(input)
  }
  return performance.now() - start
}

describe('regex backtracking guard', () => {
  it('collects the rule regexes from the modules', () => {
    const collected = new Set([...FOUND.map(({ regex }) => regex), ...PIECES_ONLY])
    const expected = [
      ...AUTH_PATHS,
      ...SECURITY_PATHS,
      // Test, fixture and tool config files, which every feature skips (S8-C25).
      TEST_FOLDER,
      TEST_FILE_NAME,
      FIXTURE_FOLDER,
      TOOL_CONFIG_FILE,
      ...SECRET_VALUE_RULES.map(({ regex }) => regex),
      // R03 name rules are data since S7-T23: these regexes find the names they check.
      ASSIGNED_NAME,
      SLACK_TOKEN_NAME,
      GENERIC_SECRET_RULE.regex,
      // "Ask Claude" (S7-T1) runs this on every changed file's hunk header.
      HUNK_RANGE,
    ]
    expect(expected.filter((regex) => !collected.has(regex))).toEqual([])
    const kinds = new Set(FOUND.map(({ kind }) => kind))
    expect([...kinds].sort()).toEqual(['line', 'path', 'secret line'])
  })

  it('builds inputs at the lengths the app gives', () => {
    const longest = (inputs: string[]) => Math.max(...inputs.map((input) => input.length))
    expect(longest(INPUTS['secret line'])).toBeLessThanOrEqual(2 * SECRET_SCAN_LINE_LIMIT)
    expect(longest(INPUTS.path)).toBeGreaterThan(PATH_LENGTH - 30)
    expect(longest(INPUTS.line)).toBeGreaterThan(LINE_LENGTH - 30)
  })

  it.each(FOUND.map((found) => [found.name, found] as const))(
    '%s finishes in time',
    (_, { regex, kind }) => {
      expect(
        timeOver(regex, INPUTS[kind]),
        `/${regex.source}/${regex.flags} on ${kind}s`,
      ).toBeLessThan(LIMIT_MS)
    },
  )

  // Also covers the regexes that aren't exported or are built while the analysis runs.
  it('analyzes the attacks as added lines and file paths in time', () => {
    const files: ChangedFile[] = ATTACKS.map(([, parts], index) => ({
      filename: `src/attack-${index}/${buildAttack(parts, PATH_LENGTH).replaceAll('\n', '')}.ts`,
      status: 'modified',
      additions: 1,
      deletions: 0,
      patch: `@@ -1,1 +1,2 @@\n+${buildAttack(parts, LINE_LENGTH).replaceAll('\n', ' ')}`,
    }))

    const start = performance.now()
    summarizePr(files)
    analyzeDiff(files)

    expect(performance.now() - start).toBeLessThan(4 * LIMIT_MS)
  })
})
