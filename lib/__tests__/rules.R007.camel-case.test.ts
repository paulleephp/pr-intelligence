/**
 * R007 - secret names written in camelCase (P9, #62). Before the name rules and the placeholder
 * filter run, the line's names are split at each camelCase boundary (clientSecret becomes
 * client_Secret), so the snake_case rules match them. Values aren't split. YAML files aren't split
 * at all (user, 2026-12-03). Code: lib/diff/util/split-camel-case.ts and lib/diff/secret.ts. The
 * rest of R007 is in rules.R007.*.test.ts.
 */
import { describe, expect, it } from "vitest";
import { splitCamelCase } from "@/lib/diff/util/split-camel-case";
import { secretFindings } from "./fixtures/rules";

const VALUE = '"abcd1234efgh5678"';

/** [severity, message] of each R007 finding for one added line. */
const found = (line: string, filename = "src/a.ts") =>
  secretFindings(line, filename).map((p) => [p.severity, p.message]);

const secret = (name: string) => [["critical", `Potential secret detected: ${name}`]];

describe("R007 - camelCase secret names (P9)", () => {
  it.each([
    ["githubToken", "GITHUB_TOKEN"],
    ["clientSecret", "GENERIC_SECRET"],
    ["jwtSecret", "JWT_SECRET"],
    ["stripeSecretKey", "STRIPE_SECRET"],
    ["slackBotToken", "SLACK_TOKEN"],
    ["awsSecretAccessKey", "AWS_SECRET"],
  ])("flags %s as %s", (name, rule) => {
    expect(found(`const ${name} = ${VALUE};`)).toEqual(secret(rule));
  });

  // Decided in P9 (user, via boba): a quoted string followed by `:` or `=` is a key, not a value.
  it.each([
    ["src/a.ts", `const cfg = { "clientSecret": ${VALUE} };`, "GENERIC_SECRET"],
    ["config/app.json", `  "clientSecret": ${VALUE},`, "GENERIC_SECRET"],
    ["src/a.ts", "const cfg = { 'githubToken': 'abcd1234efgh5678' };", "GITHUB_TOKEN"],
    ["src/a.ts", `headers["stripeSecretKey"] = ${VALUE};`, "STRIPE_SECRET"],
  ])("flags a camelCase name in a quoted key in %s: %s", (filename, line, rule) => {
    expect(found(line, filename)).toEqual(secret(rule));
  });

  it("flags a camelCase name in .env: clientSecret=abcd1234efgh5678", () => {
    expect(found("clientSecret=abcd1234efgh5678", ".env")).toEqual(secret("GENERIC_SECRET"));
  });

  // mock and test are separate words once split, so the placeholder filter skips the line.
  it.each(["mockApiKey", "testPassword"])("skips %s as a placeholder", (name) => {
    expect(found(`const ${name} = ${VALUE};`)).toEqual([]);
  });

  // "test" inside a word (con-test, la-test) isn't a placeholder word.
  it.each([
    ["contestApiKey", "API key"],
    ["latestPassword", "password"],
  ])("still flags %s", (name, kind) => {
    expect(found(`const ${name} = ${VALUE};`)).toEqual([
      ["critical", expect.stringContaining(`Potential ${kind} detected`)],
    ]);
  });

  it.each([
    'type PasswordMode = "hashed";',
    '  passwordMode: "plain" | "hashed";',
    "const passwordHash = await bcrypt.hash(input, 10);",
    `const secretary = ${VALUE};`,
    `const secretsManager = ${VALUE};`,
  ])("still doesn't flag %s", (line) => {
    expect(found(line)).toEqual([]);
  });

  // Accepted in the P9 brief: the same result as the snake_case name gives.
  it.each([
    ['const secretName = "db-credentials";', 'const secret_name = "db-credentials";'],
    ['const isSecret = "true";', 'const is_secret = "true";'],
  ])("flags %s, like %s", (camel, snake) => {
    expect(found(camel)).toEqual(secret("GENERIC_SECRET"));
    expect(found(snake)).toEqual(found(camel));
  });

  describe("values aren't split", () => {
    // Split, "abC" would become "ab_C" and pass the 4-character minimum.
    it.each(['const password = "abC";', 'const clientSecret = "abC";'])(
      "doesn't flag a value under 4 characters: %s",
      (line) => {
        expect(found(line)).toEqual([]);
      },
    );

    // Decided in #62 (boba): in config and shell files, the unquoted text after = or : is a value.
    it("still flags DB_PASSWORD=myTestPw9 in .env (split, it would look like a test placeholder)", () => {
      expect(found("DB_PASSWORD=myTestPw9", ".env")).toEqual([
        ["critical", expect.stringContaining("Potential password detected")],
      ]);
    });

    it("doesn't flag DB_PASSWORD=abC in .env", () => {
      expect(found("DB_PASSWORD=abC", ".env")).toEqual([]);
    });
  });

  // Decided in P9 (user, 2026-12-03): YAML camelCase keys mostly point to a secret
  // (secretName: tls-cert), so YAML isn't split.
  it("doesn't split names in a YAML file", () => {
    expect(found(`clientSecret: ${VALUE}`, "config/app.yml")).toEqual([]);
  });
});

describe("splitCamelCase", () => {
  it.each([
    [
      "splits a name, not its quoted value",
      "code",
      'const clientSecret = "abC";',
      'const client_Secret = "abC";',
    ],
    [
      "splits a quoted key",
      "code",
      'headers["stripeSecretKey"] = "aBc";',
      'headers["stripe_Secret_Key"] = "aBc";',
    ],
    [
      "doesn't split a run of capitals (SSOConfig)",
      "code",
      "const SSOConfig = 1;",
      "const SSOConfig = 1;",
    ],
    [
      "doesn't split an unquoted value in a config file",
      "config",
      "DB_PASSWORD=myTestPw9",
      "DB_PASSWORD=myTestPw9",
    ],
  ] as const)("%s", (_, kind, line, expected) => {
    expect(splitCamelCase(line, kind)).toBe(expected);
  });
});
