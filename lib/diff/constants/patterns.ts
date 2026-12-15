import type { PatternSeverity } from '@/types/diff/pattern'

export const SEVERITY_SCORES: Record<PatternSeverity, number> = {
  low: 10,
  medium: 25,
  high: 60,
  critical: 85,
}

// The keyword lists below are plain words, not regexes. rule-builders.ts (in secret/) turns each one
// into a name rule, where case doesn't matter, `.` is a real dot and camelCase names are already split
// with `_`. Examples: rules.R007.keyword-names.test.ts and rules.R007.ssh-keywords.test.ts.

// RX-067: piece: names that hold an API key or token.
//   Matches: `api_key` in `config.api_key`  Doesn't match: `api_url` (no test)
export const API_KEY_PATTERNS = [
  'api_key',
  'apikey',
  'api.key',
  'github_token',
  'github.token',
  'apisecret',
  'api_secret',
  'api.secret',
]

// RX-068: piece: names that hold a password or a secret key.
//   Matches: `password` in `DB_PASSWORD`  Doesn't match: `pass` (no test)
export const PASSWORD_PATTERNS = [
  'password',
  'db_password',
  'db.password',
  'database_password',
  'database.password',
  'secret_key',
  'secret.key',
]

// RX-069: piece: names that hold a private key. More name may follow, unlike the rest of RX-070.
//   Matches: `private_key` in `PRIVATE_KEY_BASE64`  Doesn't match: `public_key` (no test)
export const PRIVATE_KEY_PATTERNS = ['private_key', 'private.key']

// RX-070: piece: names that hold an SSH key or its passphrase, plus RX-069.
//   Matches: `ssh_key` in `deploy_ssh_key`  Doesn't match: `deploy_ssh`
export const SSH_PATTERNS = [
  'sshprivatekey',
  'ssh_key',
  'sshkey',
  'ssh_passphrase',
  'sshpassphrase',
  'ssh_key_passphrase',
  ...PRIVATE_KEY_PATTERNS,
]

// A public SSH key isn't a secret: an SSH keyword's value may not start with one of these.
export const PUBLIC_KEY_TYPES = ['ssh-rsa', 'ssh-ed25519', 'ecdsa-sha2-']
