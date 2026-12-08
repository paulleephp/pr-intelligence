/** Thrown by verboseRegex when a ${} piece would silently change the pattern. */
export const REGEX_ERROR_MESSAGES = {
  PIECE_HAS_FLAGS: (source: string, flags: string) =>
    `verboseRegex: piece /${source}/ has flags "${flags}", which would be dropped`,
  PIECE_HAS_WHITESPACE_OR_COMMENT: (piece: string) =>
    `verboseRegex: piece "${piece}" has whitespace or starts with #, which would be stripped; write \\x20 or \\#`,
} as const
