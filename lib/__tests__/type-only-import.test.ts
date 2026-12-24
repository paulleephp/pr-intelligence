/**
 * TYPE_ONLY_IMPORT (lib/diff/regex/import.ts; the user, 2026-12-24): an import or re-export of
 * types only, which never runs. firstUse skips it, even as a file's only match (first-use.test.ts,
 * rules.type-imports.test.ts).
 */
import { describe, expect, it } from 'vitest'
import { TYPE_ONLY_IMPORT } from '@/lib/diff/regex/import'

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
  ])('matches: %s', (line) => {
    expect(TYPE_ONLY_IMPORT.test(line)).toBe(true)
  })

  it.each([
    ['a value named type', 'import type from "y";'],
    ['a value named type, then names', 'import type, { a } from "y";'],
    ['an import-equals named type', 'import type = require("y");'],
    ['an inline type modifier (not covered on purpose)', 'import { type A } from "y";'],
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
