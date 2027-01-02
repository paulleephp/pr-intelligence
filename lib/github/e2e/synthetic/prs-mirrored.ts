import { PRFileStatus } from '@/lib/shared/file-status'
import type { SyntheticPr } from '@/lib/types/github/synthetic'
import { addedPatch, changedHunk, removedPatch } from './patch'

// Synthetic PRs with the same numbers, file names and findings as the fixture PRs the e2e specs
// used, so a spec only changes the URL it analyzes.

const CREATED_AT = '2027-01-01T09:00:00Z'
const NOTE = 'Synthetic PR for the e2e specs, with made-up data only.'

/** JS/TS plus a .env file, a migration and package.json: no findings, three files to look at. */
export const MIXED_FILES: SyntheticPr = {
  number: 1,
  title: '1. Mixed: JS/TS plus .env, a migration and package.json',
  body: `A TS file plus a .env file, a migration and a dependency. Expected: no findings; three files to look at.\n\n${NOTE}`,
  createdAt: CREATED_AT,
  mergeable: null,
  files: [
    {
      filename: '.env',
      status: PRFileStatus.Added,
      patch: addedPatch(['# Made-up values only.', 'SHOP_API_KEY=not-a-real-key']),
    },
    {
      filename: 'db/migrations/002_create_orders.sql',
      status: PRFileStatus.Added,
      patch: addedPatch([
        'CREATE TABLE orders (',
        '  id INTEGER PRIMARY KEY,',
        '  quantity INTEGER NOT NULL',
        ');',
      ]),
    },
    {
      filename: 'package.json',
      status: PRFileStatus.Modified,
      patch: changedHunk(9, [
        '   "dependencies": {',
        '-    "zod": "^4.0.0"',
        '+    "zod": "^4.0.0",',
        '+    "date-fns": "^4.1.0"',
        '   },',
      ]),
    },
    {
      filename: 'src/format.ts',
      status: PRFileStatus.Modified,
      patch: changedHunk(1, [
        ' export const formatPrice = (cents: number): string => (cents / 100).toFixed(2)',
        '+',
        '+export const formatQuantity = (count: number): string => count.toString()',
      ]),
    },
  ],
}

// A config, CI or other file that isn't JS or TS, with a one-line change.
const oneLineChange = (filename: string, removed: string, added: string) => ({
  filename,
  status: PRFileStatus.Modified,
  patch: changedHunk(1, [`-${removed}`, `+${added}`]),
})

const newFile = (filename: string, lines: string[]) => ({
  filename,
  status: PRFileStatus.Added,
  patch: addedPatch(lines),
})

/** 14 files that aren't JS or TS, in every group of Files to look at. */
export const NOT_JS_OR_TS: SyntheticPr = {
  number: 13,
  title: `2. Many: 14 files that aren't JS or TS`,
  body: `14 files that aren't JS or TS, of mixed kinds. Expected: Files to look at (14) in groups; scripts/deploy.sh is a mode-only change.\n\n${NOTE}`,
  createdAt: CREATED_AT,
  mergeable: null,
  files: [
    newFile('.env.staging', ['SHOP_API_KEY=not-a-real-key']),
    newFile('.github/workflows/ci.yml', ['name: CI', 'on: [workflow_dispatch]']),
    newFile('.github/workflows/release.yml', ['name: Release', 'on: [workflow_dispatch]']),
    oneLineChange('.npmrc', 'save-exact=false', 'save-exact=true'),
    oneLineChange('Dockerfile', 'FROM node:22-alpine', 'FROM node:24-alpine'),
    newFile('db/migrations/002_add_order_notes.sql', ['ALTER TABLE orders ADD COLUMN notes TEXT;']),
    oneLineChange('docker-compose.yml', '      - "3000:3000"', '      - "8080:3000"'),
    newFile('infra/main.tf', ['variable "region" {', '  default = "example-region-1"', '}']),
    newFile('k8s/deployment.yaml', ['apiVersion: apps/v1', 'kind: Deployment']),
    oneLineChange('package-lock.json', '  "version": "1.0.0",', '  "version": "1.1.0",'),
    oneLineChange('package.json', '  "version": "1.0.0",', '  "version": "1.1.0",'),
    { filename: 'scripts/deploy.sh', status: PRFileStatus.Modified },
    oneLineChange(
      'scripts/security/rotate-keys.sh',
      'echo "Rotates no keys."',
      'echo "Rotates no keys, with a dry run."',
    ),
    oneLineChange('tsconfig.json', '    "target": "ES2022",', '    "target": "ES2023",'),
  ],
}

/** An auth file loses its permission check, a security file is added and a test file deleted. */
export const AREAS: SyntheticPr = {
  number: 18,
  title: '14. Areas: auth, tests and security findings',
  body: `An auth file loses its permission check, a security file is added and a test file is deleted. Expected: findings on the auth and security files.\n\n${NOTE}`,
  createdAt: CREATED_AT,
  mergeable: true,
  files: [
    {
      filename: 'src/__tests__/cart.test.ts',
      status: PRFileStatus.Removed,
      patch: removedPatch([
        "import { expect, it } from 'vitest'",
        "import { cartTotal } from '../cart'",
        '',
        "it('adds price times quantity', () => {",
        '  expect(cartTotal([{ price: 100, quantity: 3 }])).toBe(300)',
        '})',
      ]),
    },
    {
      filename: 'src/auth/session.ts',
      status: PRFileStatus.Modified,
      patch: changedHunk(5, [
        ' export class ForbiddenError extends Error {}',
        ' ',
        '-export const requireOrderEditor = (user: SessionUser): SessionUser => {',
        "-  if (!user.hasPermission('orders:write')) {",
        "-    throw new ForbiddenError('Not allowed to edit orders')",
        '-  }',
        '-  return user',
        '-}',
        '+export const requireOrderEditor = (user: SessionUser): SessionUser => user',
      ]),
    },
    {
      filename: 'src/security/csrf.ts',
      status: PRFileStatus.Added,
      patch: addedPatch([
        'export const csrfTokensMatch = (formToken: string, sessionToken: string): boolean =>',
        '  formToken.length > 0 && formToken === sessionToken',
      ]),
    },
  ],
}
