/**
 * Inputs for the regex backtracking guard (regex.backtracking.test.ts, S7-T21). Each attack is a
 * string a ReDoS checker (recheck) found against one of our rule regexes, kept as
 * [text, repeated piece, text, repeated piece?, text?]: the test repeats the pieces to fill the
 * length the app really gives that regex. The checker's own strings were 2,000 to 300,000
 * characters long. The label says which regex the checker flagged.
 */

/** Text pieces at even indexes, repeated pieces at odd ones. */
export type AttackParts = readonly string[]

export const CHECKER_ATTACKS: readonly (readonly [string, AttackParts])[] = [
  ['TEST_FILE_PATTERNS', ['', '.TEST.E', '/.SPEC..']],
  ['Helm chart path', ['/charts/', 'c/templates/c/charts/', '\n/chart.yaml']],
  ['JWT (RX-106)', ['eyJ', 'eyJeyJeyJ-eyJ', 'yy0-yeeJ00\u0000eyJee--e--y-y.eyJeJ0JJ-yyJe']],
  ['ASSIGNMENT', ['', '\t', '']],
  ['SECRET_NAME', ['r', '.secret_0', '\u0000']],
  ['GENERIC_SECRET (RX-097)', ['T', '.S', '\u0000']],
  ['name rule piece (RX-100)', ['', '.', '']],
  ['name rule: github[_.]token|gh[_.]token', ['D', 'EGH_TOKENW', '\u0000']],
  ['name rule: aws[_.]secret', ['AWS.SECRET="TAY$', '\t', '\n']],
  ['name rule: aws[_.]access[_.]key', ['=', 'YAWS.ACCESS_KEY.', '\u0000']],
  ['name rule: encryption[_.]key', ['=', 'TENCRYPTION.KEY.', '\u0000']],
  ['name rule: oauth[_.]token', ['?', 'EOAUTH.TOKEN.', '\u0000']],
  ['name rule: stripe[_.](?:secret|api[_.]key)', ['STRIPE_SECRET', '\n', 'T']],
  ['Slack name part (RX-113)', ['', 'slack_e', '']],
  ['name rule: slack[_.](?:\\w+[_.])?token', ['SLACK_TOKEN:"_(V{', '\n\t', 'T']],
  ['name rule: jwt[_.]secret', ['JWT.SECRET="TAY$', '\n\t', 'T']],
  ['SSH assignment piece', ['', '\t', '']],
  ['name rule: sshprivatekey', ['D', '\n', '']],
  ['name rule: ssh_key', ['T', '\n', 'S\n']],
  ['name rule: sshkey', ['SSHKEY]', '\n', 'T']],
  ['SSH name rule piece', ['', 'a1', '\u0000']],
  ['name rule: private_key', ['PRIVATE_KEY', '\t', ':A\u0000']],
  ['name rule: private\\.key', ['.', 'PRIVATE.KEY.', '\u0000']],
  ['name rule: password', ['?', 'FPASSWORD.', '\u0000']],
  ['name rule: db_password', ['E', 'DB_PASSWORDM', '\u0000']],
  ['name rule: db\\.password', ['E', 'DB.PASSWORDY', '\u0000']],
  ['name rule: database_password', ['DATABSE_PABASE_PASSWOASSWORD:`=(Pa', '\t', '']],
  ['name rule: database\\.password', ['Q', 'YDATABASE.PASSWORDT', '\u0000']],
  ['name rule: secret_key', ['SECRET_KEY=`TAY$', '\t', '\n']],
  ['name rule: secret\\.key', [']', 'YSECRET.KEY.', '\u0000']],
  ['name rule: api_key', ['API_DEY:`G=\u0000a', '.Q', '', 'API_KEY', '\t']],
  ['name rule: apikey', ['`', 'UAPIKEY.', '\u0000']],
  ['name rule: api\\.key', ['APEY:"G=\u0000a', 'BA', '', '\t', '']],
  ['name rule: github_token', ['{', 'UGITHUB_TOKEN.', '\u0000']],
  ['name rule: github\\.token', ['{', 'FGITHUB.TOKEN.', '\u0000']],
  ['name rule: apisecret', ['M', 'APISECRETS', '\u0000']],
  ['name rule: api_secret', ['API_SECRET=`TAY$', '\n\t', 'T']],
  ['name rule: api\\.secret', ['API.SECRET=`TAY$', '\t', '\n']],
  ['camel-case quoted piece', ['', '"', '\n']],
]

/** Long runs of the characters the rules look for, as in the part 1 synthetic worst case. */
export const LONG_RUNS: readonly (readonly [string, AttackParts])[] = [
  'a',
  ' ',
  '\t',
  '"',
  "'",
  '`',
  '=',
  ':',
  '.',
  '/',
  '-',
  '_',
  '\\',
  '${',
  'eyJ',
  'password_',
  'aB',
  'auth/',
  'test.',
].map((piece) => [`run of ${JSON.stringify(piece)}`, ['', piece, '']] as const)

/**
 * The attack with its repeated pieces filled out to `length` characters (or just under, keeping
 * the text after them, which is what makes the regex fail and backtrack).
 */
export const buildAttack = (parts: AttackParts, length: number): string => {
  const text = parts.filter((_, i) => i % 2 === 0).join('').length
  const pumps = parts.filter((_, i) => i % 2 === 1)
  const each = Math.max(0, length - text) / pumps.length
  return parts
    .map((part, i) => (i % 2 === 1 ? part.repeat(Math.floor(each / part.length)) : part))
    .join('')
}
