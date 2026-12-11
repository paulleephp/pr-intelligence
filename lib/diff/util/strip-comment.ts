const QUOTES = new Set(["'", '"', '`'])
// JS/TS only. `#` isn't a comment there: `#password = "…"` is a private field.
const COMMENT_MARKER = '//'

const startsComment = (line: string, index: number): boolean => {
  const previous = index === 0 ? ' ' : line[index - 1]
  // RX-118: one space or tab. A comment marker counts only after one, so the `//` in a URL doesn't.
  //   Matches: the space in `a = 1 // x`  Doesn't match: the `1` in `a=1//x`  (strip-comment.test.ts)
  const atBoundary = /\s/.test(previous)
  return atBoundary && line.startsWith(COMMENT_MARKER, index)
}

export const stripTrailingComment = (line: string): string => {
  let openQuote: string | null = null
  for (let index = 0; index < line.length; index++) {
    const char = line[index]
    if (openQuote) {
      openQuote = char === openQuote && line[index - 1] !== '\\' ? null : openQuote
      continue
    }
    if (QUOTES.has(char)) {
      openQuote = char
      continue
    }
    if (startsComment(line, index)) {
      return line.slice(0, index)
    }
  }
  return line
}
