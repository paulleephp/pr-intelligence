/**
 * fast-check generators for changed files as GitHub sends them: any status, file names in folders
 * the rules care about, and patches that range from well-formed hunks to broken text. Lines mix
 * random text with the pieces the rule regexes look for, in short lines and in long runs.
 */
import * as fc from 'fast-check'
import { PRFileStatus } from '@/lib/shared/file-status'
import type { ChangedFile } from '@/lib/types/pr/metadata'

/** Longer than any line a reviewer would read, as long as the backtracking guard's lines. */
export const LONG_LINE_LENGTH = 10_000

const FOLDERS = [
  'src',
  'app',
  'lib',
  'auth',
  'security',
  'login',
  'session',
  '__tests__',
  'fixtures',
  'config',
  'migrations',
  'node_modules',
  '.github',
]

const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cts', '.json', '.py', '.md', '.env', '']

/** What the rules' regexes look for: names, calls, token prefixes, quotes and punctuation. */
const RULE_PIECES = [
  'password',
  'secret',
  'api_key',
  'clientSecret',
  'token',
  '=',
  ':',
  '"',
  `'`,
  '`',
  '${',
  '}',
  '(',
  ')',
  '[',
  '.',
  ',',
  ';',
  'window.location',
  'location.href = ',
  'location = ',
  'eval(',
  '.innerHTML = ',
  'md5(',
  `createHash('sha1')`,
  'Math.random()',
  'jwt.decode(',
  'rejectUnauthorized: false',
  'cors({ origin: true, credentials: true })',
  'db.query(`SELECT * FROM users WHERE id = ',
  ' + ',
  'ghp_',
  'sk-',
  'AKIA',
  'eyJ',
  '-----BEGIN PRIVATE KEY-----',
  'state=',
  'nonce=',
  'catch (e) { return true }',
  'next()',
  'isAdmin',
  '?.',
  '//',
  '/*',
  'import ',
  'type ',
  ' ',
  '\t',
  'a',
  'Z',
  '0',
  '_',
  '-',
  '/',
  '\\',
]

const rulePiece = fc.constantFrom(...RULE_PIECES)

/** Short text in any script, emoji and combining marks included. */
const anyText = fc.string({ unit: 'grapheme', maxLength: 80 })

const fileName = fc
  .tuple(
    fc.array(fc.oneof(fc.constantFrom(...FOLDERS), anyText), { maxLength: 5 }),
    fc.oneof(fc.constantFrom('index', 'login', 'users', 'a.test', 'vite.config'), anyText),
    fc.constantFrom(...EXTENSIONS),
  )
  .map(([folders, name, extension]) => [...folders, `${name}${extension}`].join('/'))

const pieceLine = fc.array(rulePiece, { maxLength: 40 }).map((pieces) => pieces.join(''))

/** One piece, or a few, repeated up to a long line: the inputs a backtracking regex chokes on. */
const longRun = fc
  .tuple(fc.array(rulePiece, { minLength: 1, maxLength: 3 }), rulePiece)
  .map(([run, end]) => {
    const unit = run.join('')
    const count = Math.ceil(LONG_LINE_LENGTH / unit.length)

    return `${unit.repeat(count).slice(0, LONG_LINE_LENGTH)}${end}`
  })

const lineText = fc.oneof(anyText, pieceLine, longRun)

const diffLine = fc
  .tuple(fc.constantFrom('+', '-', ' ', '\\', ''), lineText)
  .map(([sign, text]) => `${sign}${text}`)

const hunkHeader = fc
  .tuple(fc.nat(500), fc.nat(50), fc.nat(500), fc.nat(50))
  .map(([oldStart, oldCount, newStart, newCount]) => {
    return `@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`
  })

/** Hunks whose counts rarely match their lines, as in a cut or hand-edited patch. */
const hunks = fc
  .array(
    fc.tuple(hunkHeader, fc.array(diffLine, { maxLength: 12 })).map(([header, lines]) => {
      return [header, ...lines].join('\n')
    }),
    { minLength: 1, maxLength: 3 },
  )
  .map((parts) => parts.join('\n'))

/** Text with no hunk header at all, or one that only starts like one. */
const brokenPatch = fc.oneof(
  fc.string({ unit: 'grapheme', maxLength: 400 }),
  fc.array(diffLine, { maxLength: 6 }).map((lines) => lines.join('\n')),
  fc.constantFrom('@@', '@@ -1 +1 @@', '@@ -a,b +c,d @@\n+x', '\n\n\n', '\r\n+a\r\n'),
)

const patch = fc.oneof({ arbitrary: hunks, weight: 3 }, brokenPatch, fc.constant(''))

export const changedFile: fc.Arbitrary<ChangedFile> = fc.record({
  filename: fileName,
  status: fc.constantFrom(...Object.values(PRFileStatus)),
  additions: fc.nat(2_000),
  deletions: fc.nat(2_000),
  patch,
})

export const changedFiles = fc.array(changedFile, { maxLength: 8 })
