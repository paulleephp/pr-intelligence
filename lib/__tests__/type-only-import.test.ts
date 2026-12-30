/**
 * TYPE_ONLY_IMPORT (lib/diff/regex/import.ts; the user, 2026-12-24 and 2026-12-25): an import or
 * re-export of types only, inline `type` on every name included, which never runs. OPEN_BRACES_IMPORT:
 * an import whose braces close on a later line, joined up before the test. firstNonImportMatch skips it, even as a file's only match (first-non-import-match.test.ts,
 * rules.type-imports.test.ts).
 */
import { describe, expect, it } from 'vitest'
import { OPEN_BRACES_IMPORT, TYPE_ONLY_IMPORT } from '@/lib/diff/regex/import'

describe('TYPE_ONLY_IMPORT', () => {
  it.each([
    "import type { ChildProcess } from 'child_process'",
    'import type {',
    '  import type { Hash } from "bcrypt";',
    'import type Bcrypt from "bcrypt";',
    'import type * as cp from "child_process";',
    'export type { ChildProcess } from "child_process";',
    'export type * from "child_process";',
    'import   type{ A } from "y"',
    'import type T = require("y");',
    'export type {',
    'export type{ A } from "y";',
    'import { type A } from "y";',
    'import { type A, type B as C } from "y";',
    "import {type A,} from 'y'",
    'import { type ChildProcess, type SpawnOptions, } from "child_process";',
    'export { type ChildProcess } from "child_process";',
  ])('matches: %s', (line) => {
    expect(TYPE_ONLY_IMPORT.test(line)).toBe(true)
  })

  it.each([
    ['a value named type', 'import type from "y";'],
    ['a value named type, then names', 'import type, { a } from "y";'],
    ['an import-equals named type', 'import type = require("y");'],
    ['an inline type beside a value', 'import { type A, b } from "y";'],
    ['a default name beside an inline type', 'import a, { type B } from "y";'],
    ['a name starting with type', 'import { typeA } from "y";'],
    ['empty braces', 'import {} from "y";'],
    ['a value named type in braces', 'import { type } from "y";'],
    ['a value re-export beside a type', 'export { type A, exec } from "y";'],
    ['a value import', 'import { exec } from "child_process";'],
    ['a name starting with type', 'import typeorm from "typeorm";'],
    ['a dynamic import', 'const t = await import("types");'],
    ['type later in the line', 'const x = 1; // import type'],
    ['an exported type alias', "export type Algo = 'md5' | 'sha1'"],
    ['an exported object type', 'export type Opts = {'],
    ['a type alias', 'type X = 1'],
  ])('does not match %s: %s', (_, line) => {
    expect(TYPE_ONLY_IMPORT.test(line)).toBe(false)
  })
})

describe('OPEN_BRACES_IMPORT', () => {
  it.each([
    'import {',
    'import type {',
    'import { type A,',
    'export type {',
    '  import cp, {',
    'export {',
    // These open too; harmless, as the joined text is no type-only import
    // (rules.type-imports.test.ts and rules.inline-type-imports.test.ts scan them).
    'export type Opts = {',
    'export const x = {',
  ])('matches: %s', (line) => {
    expect(OPEN_BRACES_IMPORT.test(line)).toBe(true)
  })

  it.each([
    ['braces closed on the line', 'import { a } from "y";'],
    ['no braces', 'import a from "y";'],
  ])('does not match %s: %s', (_, line) => {
    expect(OPEN_BRACES_IMPORT.test(line)).toBe(false)
  })
})
