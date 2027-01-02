import { PRFileStatus } from '@/lib/shared/file-status'
import type { SyntheticFile, SyntheticPr } from '@/lib/types/github/synthetic'
import { addedPatch, changedHunk } from './patch'
import { pick, seededRandom } from './random'

// Synthetic PRs for what the fixture PRs didn't cover, built from one fixed seed.

const SEED = 20270103
const CREATED_AT = '2027-01-02T09:00:00Z'
const NOTE = 'Synthetic PR for the e2e specs, with made-up data only.'

// AWS's documentation uses access keys that end in EXAMPLE, which secret scanners know to skip.
// R03 still knows the AKIA format: AKIA, then 16 capitals or digits, the last 7 being EXAMPLE.
const KEY_PREFIX = 'AKIA'
const KEY_SUFFIX = 'EXAMPLE'
const KEY_RANDOM_LENGTH = 9
const KEY_CHARACTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']

const PAGING_FILE_COUNT = 25
const MODULE_WORDS = ['cart', 'order', 'price', 'stock', 'label', 'review', 'coupon', 'invoice']
const PART_WORDS = ['list', 'total', 'badge', 'filter', 'summary', 'format', 'sort', 'count']

const random = seededRandom(SEED)

const exampleAccessKey = (): string => {
  const middle = Array.from({ length: KEY_RANDOM_LENGTH }, () => pick(random, KEY_CHARACTERS))
  return `${KEY_PREFIX}${middle.join('')}${KEY_SUFFIX}`
}

/** A token in a format R03 knows, and a weak hash used to sign links. */
export const SECRET_AND_CRYPTO: SyntheticPr = {
  number: 21,
  title: '21. A token format and a weak hash',
  body: `A client gets a hard-coded access key and download links are signed with MD5. Expected: R03 on the client and R04 on the links file.\n\n${NOTE}`,
  createdAt: CREATED_AT,
  mergeable: true,
  files: [
    {
      filename: 'src/storage/client.ts',
      status: PRFileStatus.Added,
      patch: addedPatch([
        '// A made-up key in the shape AWS uses in its documentation.',
        `export const ACCESS_KEY_ID = '${exampleAccessKey()}'`,
      ]),
    },
    {
      filename: 'src/storage/links.ts',
      status: PRFileStatus.Modified,
      patch: changedHunk(1, [
        " import { createHash } from 'node:crypto'",
        ' ',
        '-export const signLink = (path: string, secret: string): string => hmac(path, secret)',
        '+export const signLink = (path: string, secret: string): string =>',
        "+  createHash('md5').update(secret + path).digest('hex')",
      ]),
    },
  ],
}

// `cart-total`, as a file name, and `cartTotal`, as the name it exports.
const kebabName = (): [string, string] => {
  const module = pick(random, MODULE_WORDS)
  const part = pick(random, PART_WORDS)
  return [`${module}-${part}`, `${module}${part[0].toUpperCase()}${part.slice(1)}`]
}

// A small new module with nothing a rule flags. The index keeps the names apart when two repeat.
const plainModule = (index: number): SyntheticFile => {
  const [fileName, exportName] = kebabName()
  return {
    filename: `src/catalog/${fileName}-${index + 1}.ts`,
    status: PRFileStatus.Added,
    patch: addedPatch([
      `export const ${exportName}${index + 1} = (count: number): number => count + 1`,
    ]),
  }
}

/** More files than one page of Changed files holds, none of them flagged. */
export const MANY_FILES: SyntheticPr = {
  number: 22,
  title: `22. Paging: ${PAGING_FILE_COUNT} new files`,
  body: `${PAGING_FILE_COUNT} small new TS files with no findings, for paging and the file search in Changed files.\n\n${NOTE}`,
  createdAt: CREATED_AT,
  mergeable: true,
  files: Array.from({ length: PAGING_FILE_COUNT }, (_, index) => plainModule(index)),
}
