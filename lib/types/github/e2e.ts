// One GitHub response as our server receives it: the status and the body, never the headers.
export interface RecordedResponse {
  status: number
  data: unknown
}

// One fixture PR's recording (S7-T30): pulls.get, and every page of pulls.listFiles together.
export interface PrRecording {
  pull: RecordedResponse
  files: RecordedResponse
}

// One fixture repository's recording (S7-T35): repos.get and repos.getLatestRelease. Kept apart
// from PrRecording because these requests have no PR number, and PRs in one repo share them.
export interface RepoRecording {
  repo: RecordedResponse
  release: RecordedResponse
}
