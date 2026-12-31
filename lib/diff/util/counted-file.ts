import type { ChangedFile } from '@/lib/types/pr/metadata'
import { ASSET_EXTENSIONS, LOCKFILES } from '../constants/blast-radius'
import { PRFileStatus } from '../constants/file'
import { SNAPSHOT_PATTERNS } from '../regex/blast-radius'
import { basename, extension, hasNoContentChange } from './changed-file'
import { isBinaryFile } from './is-binary'

// Generated or non-text files: left out of blast radius and of review size's counted lines.
export const isExcludedFromCount = (file: ChangedFile): boolean => {
  const { filename, patch, status } = file
  return (
    status === PRFileStatus.Unchanged ||
    hasNoContentChange(file) ||
    LOCKFILES.has(basename(filename).toLowerCase()) ||
    SNAPSHOT_PATTERNS.some((pattern) => pattern.test(filename)) ||
    ASSET_EXTENSIONS.has(extension(filename)) ||
    (Boolean(patch) && isBinaryFile(patch))
  )
}
