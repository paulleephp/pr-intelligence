/**
 * R007 - named rules (SECRET_NAME_RULES in lib/diff/constants/secret/rules.ts: GITHUB_TOKEN,
 * AWS_SECRET, AWS_ACCESS_KEY, ENCRYPTION_KEY, OAUTH_TOKEN, STRIPE_SECRET, SLACK_TOKEN, JWT_SECRET).
 * Since P6 (PR #55) a name counts only with an assigned literal of 4+ characters, as for the
 * keyword rules (rules.R007.keyword-decisions.test.ts) and the generic *_secret rule. The rest of
 * R007 is in rules.R007.*.test.ts.
 */
import { describe, expect, it } from "vitest";
import { FAKE, secretFindings } from "./fixtures/rules";

/** [ruleId, severity, message] of each R007 finding for one added line. */
const found = (line: string, filename = "src/a.ts") =>
  secretFindings(line, filename).map((p) => [p.ruleId, p.severity, p.message]);

const finding = (name: string) => ["R007", "critical", `Potential secret detected: ${name}`];

/** A GitHub Actions secret reference: ${{ secrets.NAME }}. */
const secretRef = (name: string) => `\${{ secrets.${name} }}`;

const WORKFLOW = ".github/workflows/ci.yml";

describe("R007 - named rules check the value (P6)", () => {
  // Regression (P6, PR #55): the named rules stopped at `name:` or `name =`, so any workflow passing
  // GITHUB_TOKEN got a critical finding. No test gave a named rule a non-literal value before.
  it.each([
    [WORKFLOW, `          GITHUB_TOKEN: ${secretRef("GITHUB_TOKEN")}`],
    [WORKFLOW, `      SLACK_BOT_TOKEN: ${secretRef("SLACK_BOT_TOKEN")}`],
    [WORKFLOW, `      AWS_ACCESS_KEY_ID: ${secretRef("AWS_ACCESS_KEY_ID")}`],
    [WORKFLOW, `      AWS_SECRET_ACCESS_KEY: ${secretRef("AWS_SECRET_ACCESS_KEY")}`],
    ["src/a.ts", "const github_token = process.env.GITHUB_TOKEN;"],
    ["src/a.ts", "const jwt_secret = getSecret();"],
    ["src/a.ts", 'const stripe_secret = await vault.read("stripe");'],
    ["src/a.ts", "  encryption_key: config.encryptionKey,"],
    ["src/a.ts", "  oauth_token: oauthToken,"],
    ["src/a.ts", "  github_token: string;"],
    ["deploy.sh", 'export OAUTH_TOKEN="$OAUTH_TOKEN"'],
    [".env", `ENCRYPTION_KEY=\${VAULT_ENCRYPTION_KEY}`],
  ])("doesn't flag a value that isn't a literal in %s: %s", (filename, line) => {
    expect(found(line, filename)).toEqual([]);
  });

  it.each([
    ["src/a.ts", 'jwt_secret = "abcd1234"', "JWT_SECRET"],
    [".env", "AWS_SECRET=abcd1234", "AWS_SECRET"],
    ["src/a.ts", 'const gh_token = "abcd1234";', "GITHUB_TOKEN"],
    ["src/a.ts", 'const aws_access_key_id = "abcd1234efgh";', "AWS_ACCESS_KEY"],
    ["config/app.yml", "encryption_key: abcd1234", "ENCRYPTION_KEY"],
    ["deploy.sh", 'export OAUTH_TOKEN="abcd1234"', "OAUTH_TOKEN"],
    ["src/a.ts", 'const stripe_api_key: string = "abcd1234";', "STRIPE_SECRET"],
    [".env", "SLACK_WEBHOOK_TOKEN=abcd1234", "SLACK_TOKEN"],
  ])("flags a literal in %s: %s as %s", (filename, line, name) => {
    expect(found(line, filename)).toEqual([finding(name)]);
  });

  // A real token is still caught by its value, whatever the line looks like.
  it("flags a GitHub token assigned in a workflow", () => {
    const token = FAKE.ghp.replace("ghp_", "ghs_");

    expect(found(`      GITHUB_TOKEN: ${token}`, WORKFLOW)).toEqual([finding("GITHUB_TOKEN")]);
  });

  // Decided in P6, as in P1: the 4-character minimum. SLACK_BOT_TOKEN= was flagged before P6.
  it.each([
    [".env", "SLACK_BOT_TOKEN="],
    ["src/a.ts", 'const github_token = "";'],
    ["src/a.ts", 'const github_token = "abc";'],
  ])("doesn't flag %s: %s, a value under 4 characters", (filename, line) => {
    expect(found(line, filename)).toEqual([]);
  });

  it("flags a 4-character value", () => {
    expect(found('const github_token = "abcd";')).toEqual([finding("GITHUB_TOKEN")]);
  });
});

// Since P6 the named rules use the keyword rules' builder, so they take the same assignment forms.
describe("R007 - named rules: assignment forms (P6)", () => {
  it.each([
    ["a dotted name", 'config.github_token = "abcd1234";'],
    ["an object key", "const opts = { github_token: 'abcd1234' };"],
    // Before P6 the bracket form was only caught as the API key keyword github_token.
    ["a bracket key", 'headers["github_token"] = "abcd1234";'],
    ["??=", 'opts.github_token ??= "abcd1234";'],
  ])("flags %s: %s", (_, line) => {
    expect(found(line)).toEqual([finding("GITHUB_TOKEN")]);
  });

  it("doesn't flag a type alias", () => {
    expect(found('type GITHUB_TOKEN_KIND = "classic";')).toEqual([]);
  });
});
