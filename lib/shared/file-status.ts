// A changed file's status as GitHub reports it. Shared by the engine and the frontend (S8-C6),
// so the frontend never imports lib/diff.
export enum PRFileStatus {
  Added = 'added',
  Removed = 'removed',
  Modified = 'modified',
  Renamed = 'renamed',
  Copied = 'copied',
  Changed = 'changed',
  Deleted = 'deleted',
  Unchanged = 'unchanged',
}
