import { PRFileStatus } from '@/lib/shared/file-status'

// The enum lives in shared code (S8-C6); the engine keeps importing it from here.
export { PRFileStatus }

export const MIGRATION_MODIFIED_STATUSES: readonly string[] = [
  PRFileStatus.Modified,
  PRFileStatus.Renamed,
  PRFileStatus.Changed,
]

export const DELETED_STATUSES: readonly string[] = [PRFileStatus.Removed, PRFileStatus.Deleted]

export const CHANGED_STATUSES: readonly string[] = [
  PRFileStatus.Added,
  ...MIGRATION_MODIFIED_STATUSES,
  ...DELETED_STATUSES,
]
