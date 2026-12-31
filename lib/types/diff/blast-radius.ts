export type BlastRadiusLevel = 'contained' | 'moderate' | 'wide'

export type TestSignalState = 'no-source-changes' | 'no-tests' | 'tests-changed'

export interface BlastRadiusFileCount {
  counted: number
  excluded: number
  level: BlastRadiusLevel
}

export interface BlastRadiusSpread {
  modules: string[]
  level: BlastRadiusLevel
}

export interface BlastRadiusTests {
  state: TestSignalState
  sourceFiles: number
  testFiles: number
}

// The JS/TS file with the most counted lines (as review size counts them); null with none to count.
export interface BlastRadiusLargestFile {
  filename: string
  lines: number
  level: BlastRadiusLevel
}

export interface BlastRadius {
  level: BlastRadiusLevel
  fileCount: BlastRadiusFileCount
  spread: BlastRadiusSpread
  largestFile: BlastRadiusLargestFile | null
  tests: BlastRadiusTests
}

export interface LevelThresholds {
  contained: number
  moderate: number
}
