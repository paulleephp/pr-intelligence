import type { LevelThresholds } from '@/lib/types/diff/blast-radius'
import { PRFileStatus } from './file'

export const FILE_COUNT_THRESHOLDS: LevelThresholds = { contained: 10, moderate: 30 }

export const SPREAD_THRESHOLDS: LevelThresholds = { contained: 1, moderate: 3 }

// Counted lines of the largest JS/TS file (S7-T26): up to 100 contained, 101–400 moderate.
export const LARGEST_FILE_THRESHOLDS: LevelThresholds = { contained: 100, moderate: 400 }

export const CONTAINER_FOLDERS: ReadonlySet<string> = new Set([
  'src',
  'lib',
  'app',
  'packages',
  'apps',
  'libs',
  'services',
  'modules',
])

export const ROOT_MODULE = '(root)'

export const LOCKFILES: ReadonlySet<string> = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'npm-shrinkwrap.json',
  'bun.lockb',
])

export const ASSET_EXTENSIONS: ReadonlySet<string> = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'avif',
  'svg',
  'ico',
  'bmp',
  'woff',
  'woff2',
  'ttf',
  'otf',
  'eot',
  'mp4',
  'webm',
  'mov',
  'mp3',
  'wav',
  'pdf',
  'zip',
  'gz',
  'tar',
])

export const TEST_SIGNAL_STATUSES: readonly string[] = [
  PRFileStatus.Added,
  PRFileStatus.Modified,
  PRFileStatus.Renamed,
]
