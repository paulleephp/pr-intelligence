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

export type RecordedRequest = keyof PrRecording
