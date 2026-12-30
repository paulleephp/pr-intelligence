// What Claude is asked to judge for each rule whose findings may be sent (S7-T4; the user,
// 2026-12-29): the page shows it as a sent finding's reason. One line each, a question the rule
// can't answer by itself. D33's wording where it had one; keys match lib/llm/areas.ts.

/** A sent finding's question, by rule. */
export const ASK_CLAUDE_QUESTIONS: Readonly<Record<string, string>> = {
  R02: 'Was the check removed, or moved somewhere else (e.g. middleware)?',
  R06: 'Is this hash or cipher used for security, or only for something like a cache key?',
  R07: 'Did hashing get weaker (lower cost factor, faster algorithm)?',
  R09: 'Is the value validated or constant before the page navigates to it?',
  R10: 'Is the input sanitized or constant?',
  R11: 'Is the state or nonce made fresh for each login, or fixed?',
  R12: "Can a visitor's input reach the query, or is every value a parameter?",
  R13: 'Are certificate checks off only for local development, or in production too?',
  R14: "Is the token checked somewhere else before it's trusted?",
  R15: 'Does this random value protect anything, such as a token, password or ID?',
  R16: 'If the check throws, is the request refused or let through?',
  R17: 'Which sites can send requests with credentials, and should they?',
}
