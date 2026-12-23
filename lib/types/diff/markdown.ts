/** AI spec tools whose folders the Markdown line names (S7.2-T9). */
export type SpecTool = 'openspec' | 'kiro' | 'spec-kit'

/** One AI spec tool's Markdown in the PR. */
export interface SpecToolMarkdown {
  tool: SpecTool
  /** OpenSpec changes or Kiro specs: their folders with Markdown in this PR. Left out when none. */
  folders?: number
}

/** The PR's Markdown files: left out of the review and of every count (S7.2-T9). */
export interface MarkdownSummary {
  files: number
  /** Left out when no Markdown file is in an AI spec folder. */
  specTools?: SpecToolMarkdown[]
}
