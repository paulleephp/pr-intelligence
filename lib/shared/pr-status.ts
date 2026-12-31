// A PR's state as GitHub reports it, mapped to ours. Shared by the GitHub client and the
// metadata schema, which the frontend loads (S8-C6), so the frontend never imports lib/github.
export const PR_STATUS_MAP = {
  OPEN: 'open',
  CLOSED: 'closed',
  MERGED: 'merged',
} as const
