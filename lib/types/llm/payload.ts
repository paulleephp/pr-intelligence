/**
 * One finding as it is sent to Claude: the rule, the file and the patch lines around the
 * flagged line (SPRINT7.md "What is sent"). S7-T1 builds these; S7-T2 sends them.
 */
export interface AssessmentFinding {
  id: string
  ruleId: string
  condition: string
  filename: string
  /** The flagged line in the new file, when it has one (R002 on a removed line has none). */
  line?: number
  /** Patch lines with their `+`/`-`/space markers, the flagged line ±5. */
  snippet: string
}

export interface AssessmentPayload {
  findings: AssessmentFinding[]
}
