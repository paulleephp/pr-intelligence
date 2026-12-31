/**
 * IMPORT_LINE (lib/diff/regex/import.ts): a line that only brings a module in, or a line of an
 * import over several lines (a lone name, or `} from "…"`). R06, R07, R09 and R10 skip such
 * lines when the file has a matching line that uses the module (first-non-import-match.test.ts,
 * rules.first-non-import-match.test.ts).
 */
import { describe, expect, it } from 'vitest'
import { IMPORT_LINE } from '@/lib/diff/regex/import'

describe('IMPORT_LINE', () => {
  it.each([
    `import x from "y";`,
    `import { a } from 'y'`,
    `import type { T } from "y";`,
    `import "y";`,
    `import * as cp from 'child_process';`,
    `import bcrypt, { hash } from "bcrypt";`,
    `import cp = require('child_process');`,
    `  import md5 from "md5";`,
    `export { a } from "y";`,
    `export * from 'y'`,
    `export * as cp from "child_process";`,
    `export { default as md5 } from "md5";`,
    `const { exec } = require("child_process");`,
    `let x = require('y')`,
    `var cp = require ( "child_process" ) ;`,
    `const cp = require("child_process")   `,
    '  md5,',
    '  md5',
    '  type Foo,',
    '  default as md5,',
    '  exec as run ,',
    `} from "md5";`,
    `}from 'md5'`,
    `const run = require("child_process").exec;`,
    `const bcrypt = require("bcrypt").default;`,
    `const fs = require("fs").promises;`,
    `require("bcrypt");`,
    `module.exports = require("./hash");`,
    `exports.md5 = require("md5");`,
    `module.exports.hash = require("bcrypt").hash;`,
    `} = require("child_process");`,
    `  b = require("b"),`,
    `  b = require("b");`,
    `const a = require("a"), b = require("b");`,
  ])('matches: %s', (line) => {
    expect(IMPORT_LINE.test(line)).toBe(true)
  })

  it.each([
    ['a dynamic import', `const cp = await import("child_process");`],
    ['a bare dynamic import', `import("child_process").then(run);`],
    ['a call on require(…)', `require("child_process").exec(cmd);`],
    ['a declaration that calls on require(…)', `const hash = require("crypto").createHash("md5");`],
    ['a declaration that runs a command', `const out = require("child_process").execSync("ls");`],
    ['a require of an unquoted name', 'const cp = require(name);'],
    ['module.exports set to an object', 'module.exports = { hash: md5(x) };'],
    ['a use after a require in one declaration', `const a = require("a"), b = md5(x);`],
    ['a require and a use on one line', `const { exec } = require("cp"); exec(cmd);`],
    ['a name starting with import', 'const important = 1;'],
    ['a name starting with export', 'exportData(from);'],
    ['an export that is no re-export', 'export const hash = md5(password);'],
    ['a declaration without require', 'const hash = await bcrypt.hash(password, 4);'],
    ['a use of the module', `exec("rm -rf " + userInput);`],
    ['the word import later in the line', `log("import md5 from md5");`],
    ['a call inside braces', '  md5(x),'],
    ['a statement with one name', '  return md5'],
    ['two names on one line', '  md5, sha1,'],
    ['a closing brace without from', `} md5("x");`],
  ])('does not match %s: %s', (_, line) => {
    expect(IMPORT_LINE.test(line)).toBe(false)
  })
})
