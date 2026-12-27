export type DiffHunks = {
  added: string[]
  removed: string[]
  context: string[]
  addedLineNumbers?: number[]
  /** Each unchanged line's number in the new file, in the order of `context` (R024, S8-C2). */
  contextLineNumbers?: number[]
  /** Each removed line's number in the old file, in the order of `removed`. */
  removedLineNumbers?: number[]
  /** Which hunk each added line is in (0 for the first), in the order of `added`. */
  addedHunks?: number[]
  /** Which hunk each removed line is in, in the order of `removed`. */
  removedHunks?: number[]
}
