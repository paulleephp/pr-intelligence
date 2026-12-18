export type MessageFn = (filename: string, match: string) => string

/** The text a rule found in a line, or undefined. */
export type LineMatcher = (line: string) => string | undefined
