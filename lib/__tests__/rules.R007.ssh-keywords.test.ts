/**
 * R007 - SSH keys found by name (SSH_PATTERNS in lib/diff/constants/patterns.ts). Since P2 (PR #41)
 * a name counts only with ssh_key, ssh_private_key or ssh_passphrase (also joined, as in sshKey),
 * or private_key. The plain words ssh and openssh and public key prefixes don't count. Private key
 * blocks are caught by their header (PRIVATE_KEY, rules.R007.formats.test.ts). How a keyword name
 * is matched: rules.R007.keyword-names.test.ts.
 */
import { describe, expect, it } from "vitest";
import { secretFindings } from "./fixtures/rules";

/** [ruleId, severity, message] of each R007 finding for one added line. */
const found = (line: string, filename = "src/a.ts") =>
  secretFindings(line, filename).map((p) => [p.ruleId, p.severity, p.message]);

const SSH_FINDING = ["R007", "critical", "Potential SSH key detected"];

describe("R007 - SSH keyword names (P2)", () => {
  // Regression (P2, PR #41): reported as critical SSH keys while the plain word ssh counted.
  // deploy_ssh is the accepted risk: an SSH secret under a name without a specific keyword is missed.
  it.each([
    ["src/a.ts", '  sshHost: "build.acme.io",'],
    ["src/a.ts", '  sshPort: "2222",'],
    ["src/a.ts", 'const sshUser = "deploy";'],
    ["src/a.ts", 'const opensshVersion = "9.6p1";'],
    ["src/a.ts", 'const deploy_ssh = "abcd1234efgh5678";'],
    [".env", "SSH_USER=deploy"],
  ])("doesn't flag %s: %s, a name with only the word ssh", (filename, line) => {
    expect(found(line, filename)).toEqual([]);
  });

  // Regression (P2, PR #41): ssh-keygen's default 3072-bit RSA key ends in a single `=`, so the line
  // read like `ssh-rsa <name> = <value>`.
  it.each([
    ["config/cloud-init.yml", "  - ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC7Q= deploy@host"],
    [".env", "DEPLOY_PUBKEY=ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC7Q= deploy@host"],
  ])("doesn't flag a public key ending in = in %s: %s", (filename, line) => {
    expect(found(line, filename)).toEqual([]);
  });

  it.each([
    ["src/a.ts", 'const ssh_private_key = "abcd1234efgh5678";'],
    ["src/a.ts", 'const ssh_key = "abcd1234efgh5678";'],
    ["src/a.ts", '  sshKey: "abcd1234efgh5678",'],
    ["src/a.ts", 'const sshPrivateKey = "abcd1234efgh5678";'],
    ["src/a.ts", 'const sshPassphrase = "hunter2xyz";'],
    ["src/a.ts", 'const SSHKEY = "abcd1234efgh5678";'],
    ["src/a.ts", 'const private_key = "abcd1234efgh5678";'],
    ["src/a.ts", 'config.private.key = "abcd1234efgh5678";'],
    [".env", "SSH_PASSPHRASE=hunter2xyz"],
    [".env", "SSH_PRIVATE_KEY=abcd1234efgh5678"],
    [".env", "GOOGLE_PRIVATE_KEY=abcd1234efgh5678"],
    ["config/app.yml", "ssh_key: abcd1234efgh5678"],
  ])("flags %s: %s as a critical SSH key", (filename, line) => {
    expect(found(line, filename)).toEqual([SSH_FINDING]);
  });
});
