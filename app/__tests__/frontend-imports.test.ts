/**
 * The frontend never loads server-only code (S8-C6, S8-C7): from every non-test file in app/
 * and src/, follow each value import, `@/` and relative alike, and no file reached may be in
 * lib/github, lib/llm, lib/diff, lib/rule-eval, lib/rate-limit, lib/visitor or lib/response.
 * The lint rule stops direct imports; this catches indirect ones and odd relative paths too.
 */
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  isServerOnly,
  ROOT,
  reachableFrom,
  repoPath,
  resolveImport,
  sourceFilesIn,
  valueImports,
} from './import-graph'

const entries = [...sourceFilesIn('app'), ...sourceFilesIn('src')]
const reached = reachableFrom(entries)

describe("the frontend's imports", () => {
  it('start from the pages and their components, not tests', () => {
    const paths = entries.map(repoPath)

    expect(paths).toContain('src/main.tsx')
    expect(paths).toContain('src/entry-server.tsx')
    expect(paths.filter((path) => path.includes('__tests__'))).toEqual([])
  })

  it('reach the shared code in lib/ the frontend needs', () => {
    const paths = [...reached.keys()].map(repoPath)

    expect(paths).toContain('lib/url.ts')
    expect(paths.some((path) => path.startsWith('lib/shared/'))).toBe(true)
  })

  // Each failure is the chain of imports into the first server-only file; what that file
  // imports in turn isn't listed.
  it('never reach server-only code', () => {
    const leaks: string[] = []
    for (const chain of reached.values()) {
      const file = chain.at(-1) ?? ''
      const importer = chain.at(-2) ?? ''
      if (isServerOnly(file) && !isServerOnly(importer)) leaks.push(chain.map(repoPath).join(' → '))
    }

    expect(leaks).toEqual([])
  })
})

describe('valueImports', () => {
  it.each([
    ["import { a } from 'x'", ['x']],
    ["import a from 'x'", ['x']],
    ["import * as a from 'x'", ['x']],
    ["import 'x'", ['x']],
    ["import { type A, b } from 'x'", ['x']],
    ["export * from 'x'", ['x']],
    ["export { a } from 'x'", ['x']],
    ["const m = await import('x')", ['x']],
    ["import type { A } from 'x'", []],
    ["import { type A, type B } from 'x'", []],
    ["export type { A } from 'x'", []],
    ["export { type A } from 'x'", []],
  ])('%s: %j', (source, specifiers) => {
    expect(valueImports(source)).toEqual(specifiers)
  })
})

describe('resolveImport', () => {
  const from = join(ROOT, 'lib/shared/verbose-regex.ts')

  // Lint globs don't normalise paths; the file system does.
  it('follows a relative path that steps back in', () => {
    const target = resolveImport('../shared/../diff/core', from)

    expect(repoPath(target ?? '')).toBe('lib/diff/core.ts')
    expect(isServerOnly(target ?? '')).toBe(true)
  })

  it('resolves `@/` from the repo root, as Vite does', () => {
    expect(repoPath(resolveImport('@/lib/llm/ask-claude', from) ?? '')).toBe(
      'lib/llm/ask-claude.ts',
    )
  })

  it('skips packages and assets', () => {
    expect(resolveImport('react', from)).toBeUndefined()
    expect(resolveImport('@/app/globals.css', from)).toBeUndefined()
  })

  it('throws for an import it cannot find, rather than miss code', () => {
    expect(() => resolveImport('./no-such-file', from)).toThrow(/can't resolve/)
  })
})

describe('isServerOnly', () => {
  it.each([
    ['lib/diff/core.ts', true],
    ['lib/llm/ask-claude.ts', true],
    ['lib/shared/finding-id.ts', false],
    ['lib/diffs/a.ts', false],
    ['lib/url.ts', false],
  ])('%s: %s', (path, serverOnly) => {
    expect(isServerOnly(join(ROOT, path))).toBe(serverOnly)
  })
})
