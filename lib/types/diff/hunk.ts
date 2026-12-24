export type DiffHunks = {
  added: string[]
  removed: string[]
  context: string[]
  addedLineNumbers?: number[]
  /** Each removed line's number in the old file, in the order of `removed`. */
  removedLineNumbers?: number[]
  /** Which hunk each added line is in (0 for the first), in the order of `added`. */
  addedHunks?: number[]
  /** Which hunk each removed line is in, in the order of `removed`. */
  removedHunks?: number[]
}
