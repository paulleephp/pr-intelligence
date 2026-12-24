export type DiffHunks = {
  added: string[]
  removed: string[]
  context: string[]
  addedLineNumbers?: number[]
  /** Each removed line's number in the old file, in the order of `removed`. */
  removedLineNumbers?: number[]
}
