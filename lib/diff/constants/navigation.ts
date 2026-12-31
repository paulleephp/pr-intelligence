// R09: where a value an attacker controls comes from (S8-C10). A bare `location = …` counts only
// when its value comes from one of these, matched as written anywhere in the value. The sources
// that need a regex are ATTACKER_SOURCE_PATTERNS (regex/navigation.ts): `location.hash`,
// `.search` or `.href`, and `new URLSearchParams(…).get(`.
export const ATTACKER_SOURCES: readonly string[] = [
  'decodeURIComponent(',
  'decodeURI(',
  'searchParams.get(',
  'document.referrer',
  'document.URL',
  'window.name',
]
