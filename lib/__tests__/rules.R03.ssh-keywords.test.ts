/**
 * R03 - SSH keys found by name (SSH_PATTERNS in lib/diff/constants/patterns.ts). Since P2 (PR #41)
 * a name counts only with ssh_key or ssh_passphrase (also joined, as in sshKey), or private_key.
 * The plain words ssh and openssh and public key prefixes don't count. Since P10 (#70) an SSH
 * keyword must end the name (private_key needn't), and a public key value isn't flagged. Private
 * key blocks are caught by their header (PRIVATE_KEY, rules.R03.formats.test.ts). How a keyword
 * name is matched: rules.R03.keyword-names.test.ts. Since S8-C12 a name gives no R03 finding: these
 * checks serve only "Ask Claude"'s scan, so the tests here run them through
 * findFirstTokenOrNameSecret (getSecretsOutsideComments). "flags" means that scan finds it.
 */
import { describe, expect, it } from 'vitest'
import { getSecretsOutsideComments } from './fixtures/rules'

/** [ruleId, severity, message] of each R03 finding for one added line. */
const found = (line: string, filename = 'src/a.ts') =>
  getSecretsOutsideComments(line, filename).map((p) => [p.ruleId, p.severity, p.message])

const SSH_FINDING = ['R03', 'critical', 'Potential SSH key detected']

describe('R03 - SSH keyword names (P2)', () => {
  // Regression (P2, PR #41): reported as critical SSH keys while the plain word ssh counted.
  // deploy_ssh is the accepted risk: an SSH secret under a name without a specific keyword is missed.
  it.each([
    ['src/a.ts', `  sshHost: "build.acme.io",`],
    ['src/a.ts', `  sshPort: "2222",`],
    ['src/a.ts', `const sshUser = "deploy";`],
    ['src/a.ts', `const opensshVersion = "9.6p1";`],
    ['src/a.ts', `const deploy_ssh = "abcd1234efgh5678";`],
  ])(`doesn't flag %s: %s, a name with only the word ssh`, (filename, line) => {
    expect(found(line, filename)).toEqual([])
  })

  // Regression (P2, PR #41): ssh-keygen's default 3072-bit RSA key ends in a single `=`, so the line
  // read like `ssh-rsa <name> = <value>`.
  it.each([
    `  'ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC7Q= deploy@host',`,
    `const DEPLOY_PUBKEY = "ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC7Q= deploy@host";`,
  ])(`doesn't flag a public key ending in =: %s`, (line) => {
    expect(found(line)).toEqual([])
  })

  it.each([
    ['src/a.ts', `const ssh_private_key = "abcd1234efgh5678";`],
    ['src/a.ts', `const ssh_key = "abcd1234efgh5678";`],
    ['src/a.ts', `  sshKey: "abcd1234efgh5678",`],
    ['src/a.ts', `const sshPrivateKey = "abcd1234efgh5678";`],
    ['src/a.ts', `const sshPassphrase = "hunter2xyz";`],
    ['src/a.ts', `const SSHKEY = "abcd1234efgh5678";`],
    ['src/a.ts', `const private_key = "abcd1234efgh5678";`],
    ['src/a.ts', `config.private.key = "abcd1234efgh5678";`],
    ['src/a.ts', `const SSH_PASSPHRASE = "hunter2xyz";`],
    ['src/a.ts', `const GOOGLE_PRIVATE_KEY = "abcd1234efgh5678";`],
  ])('flags %s: %s as a critical SSH key', (filename, line) => {
    expect(found(line, filename)).toEqual([SSH_FINDING])
  })
})

describe('R03 - an SSH keyword must end the name (P10)', () => {
  // Regression (P10, #70): flagged as critical SSH keys while more name could follow the keyword.
  it.each([
    ['src/a.ts', `const SSH_KEY_PATH = "/home/u/.ssh/id_rsa";`],
    ['src/a.ts', `const SSH_KEYGEN_ARGS = "-t ed25519";`],
    ['src/a.ts', `const sshKeys = "abcd1234efgh5678";`],
    ['src/a.ts', `sshKeyPath = "~/.ssh/id_rsa";`],
  ])(`doesn't flag %s: %s`, (filename, line) => {
    expect(found(line, filename)).toEqual([])
  })

  // Accepted in the P10 brief: a key under a name that goes on after the SSH keyword is missed.
  it.each([
    ['src/a.ts', `const SSH_KEY_B64 = "abcd1234efgh5678";`],
    ['src/a.ts', `const sshKeyValue = "abcd1234efgh5678";`],
  ])('misses %s: %s (accepted)', (filename, line) => {
    expect(found(line, filename)).toEqual([])
  })

  // ssh_key_passphrase is a keyword of its own (#70), so the passphrase stays flagged.
  it.each([
    ['src/a.ts', `const deploy_ssh_key = "abcd1234efgh5678";`],
    ['src/a.ts', `const SSH_KEY_PASSPHRASE = "hunter2xyz";`],
    ['src/a.ts', `const sshKeyPassphrase = "hunter2xyz";`],
  ])('still flags %s: %s', (filename, line) => {
    expect(found(line, filename)).toEqual([SSH_FINDING])
  })

  // Decided (user, 2026-12-03): private_key may go on, because a base64 key has no BEGIN header for
  // the PRIVATE_KEY rule to catch. So privateKeyPath is a known false alarm.
  it.each([
    ['src/a.ts', `const PRIVATE_KEY_BASE64 = "abcd1234efgh5678";`],
    ['src/a.ts', `const privateKeyPem = "abcd1234efgh5678";`],
    ['src/a.ts', `const privateKeyPath = "~/.ssh/id_ed25519";`],
  ])('still flags a private_key name that goes on: %s: %s', (filename, line) => {
    expect(found(line, filename)).toEqual([SSH_FINDING])
  })

  it.each([
    ['src/a.ts', `const cfg = { ssh_key: "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIB7 u@h" };`],
    ['src/a.ts', `const sshKey = 'ecdsa-sha2-nistp256 AAAAE2VjZHNhLXNoYTItbmlzdHAy u@h';`],
    ['src/a.ts', `const SSH_KEY = "ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC7Q u@h";`],
  ])(`doesn't flag a public key value in %s: %s`, (filename, line) => {
    expect(found(line, filename)).toEqual([])
  })
})
