// Shared by the engine's regexes and lib/url.ts, which the frontend loads (S8-C6), so the
// frontend never imports lib/diff.

/** Thrown when a ${} piece would silently change the pattern. */
const REGEX_ERROR_MESSAGES = {
  PIECE_HAS_FLAGS: (source: string, flags: string) =>
    `verboseRegex: piece /${source}/ has flags "${flags}", which would be dropped`,
  PIECE_HAS_WHITESPACE_OR_COMMENT: (piece: string) =>
    `verboseRegex: piece "${piece}" has whitespace or starts with #, which would be stripped; write \\x20 or \\#`,
} as const

// A ${} value is pasted in as text: a string as it is, a RegExp as its pattern, so shared
// pieces can be regexes too. A piece that would silently change the pattern throws when the
// regex is built: a RegExp with flags (they'd be dropped), or a piece with whitespace or a
// leading # (the cleanup below would strip it).
type RegexPart = string | RegExp
type RegexTag = (strings: TemplateStringsArray, ...values: RegexPart[]) => RegExp

// credit: napuzba
// https://napuzba.com/improve-regular-expressions/
// to match a literal space or #, you must write \x20 or \#
// usage: verboseRegex(flags)`literal`;
//    ex: verboseRegex('gm')`\bNODE_ENV\b`;
export function verboseRegex(flags: string): RegexTag
export function verboseRegex(strings: TemplateStringsArray, ...values: RegexPart[]): RegExp
export function verboseRegex(
  first: string | TemplateStringsArray,
  ...rest: RegexPart[]
): RegExp | RegexTag {
  return typeof first === 'string' ? build(first) : build('')(first, ...rest) // no flags specified
}

const build =
  (flags: string): RegexTag =>
  (strings, ...values): RegExp => {
    const raw = String.raw(strings, ...values.map(pieceText))
    const cleaned = raw
      .replace(/(^|(?<!\\)\s+)#.*$/gm, '') // Strip unescaped # comments
      .replace(/\s+/g, '') // Strip whitespace

    return new RegExp(cleaned, flags)
  }

const pieceText = (piece: RegexPart): string => {
  if (piece instanceof RegExp && piece.flags) {
    throw new Error(REGEX_ERROR_MESSAGES.PIECE_HAS_FLAGS(piece.source, piece.flags))
  }
  const text = piece instanceof RegExp ? piece.source : piece
  if (/\s|^#/.test(text)) {
    throw new Error(REGEX_ERROR_MESSAGES.PIECE_HAS_WHITESPACE_OR_COMMENT(text))
  }
  return text
}
