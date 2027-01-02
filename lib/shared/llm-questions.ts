// What the LLM is asked to judge for each rule whose findings may be sent: the page shows it as a
// sent finding's reason. One line each, a question the rule can't answer by itself. Keys match
// lib/llm/areas.ts.

/** A sent finding's question, by rule. */
export const LLM_QUESTIONS: Readonly<Record<string, string>> = {
  R02: 'Was the check removed, or moved somewhere else (e.g. middleware)?',
  R04: 'Is this hash or cipher used for security, or only for something like a cache key?',
  R05: 'Did hashing get weaker (lower cost factor, faster algorithm)?',
  R07: 'Is the value validated or constant before the page navigates to it?',
  R08: 'Is the input sanitized or constant?',
  R09: 'Is the state or nonce made fresh for each login, or fixed?',
  R10: `Can a visitor's input reach the query, or is every value a parameter?`,
  R11: 'Are certificate checks off only for local development, or in production too?',
  R12: `Is the token checked somewhere else before it's trusted?`,
  R13: 'Does this random value protect anything, such as a token, password or ID?',
  R14: 'If the check throws, is the request refused or let through?',
  R15: 'Which sites can send requests with credentials, and should they?',
}
