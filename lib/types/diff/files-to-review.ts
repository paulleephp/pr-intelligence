// A changed file a reviewer may want to open. Not a finding: no severity (S7-T22).
export type FileToReviewKind =
  | 'migration'
  | 'dependencies'
  | 'env'
  | 'config'
  | 'ci'
  | 'infrastructure'
  | 'script'
  | 'auth'
  | 'security'
  | 'tests'

export type MigrationChange = 'added' | 'modified' | 'deleted'

export interface FileToReview {
  filename: string
  kind: FileToReviewKind
  // Only for `migration`.
  change?: MigrationChange
  // Only for `script`: modified with no content change, so likely a permission change.
  likelyPermissionChange?: boolean
}
