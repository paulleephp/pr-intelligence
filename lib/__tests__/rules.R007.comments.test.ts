/**
 * R007 - secrets in comments aren't flagged (P12, #71). Decided (user, 2026-12-01): "a human review
 * would easily catch them", and that covers token values too. The comment is removed first and every
 * R007 check runs on the code that's left; a line that is all comment is skipped. Comments are `//`
 * in code files and `#` in config and shell files; in JS/TS a line starting with `/*` or `*` is a
 * block comment. Code: removeComments in lib/diff/secret.ts and lib/diff/util/strip-comment.ts. How
 * a trailing comment affects the low-risk filter: rules.R007.skips.test.ts.
 */
import { describe, expect, it } from "vitest";
import { FAKE, secretFindings } from "./fixtures/rules";

/** Messages of the R007 findings for one added line. */
const found = (line: string, filename = "src/a.ts") =>
  secretFindings(line, filename).map((p) => p.message);

describe("R007 - comments (P12)", () => {
  it.each([
    ["src/a.ts", '// password = "hunter2xyz"'],
    ["src/a.ts", 'const a = 1; // password = "hunter2xyz"'],
    ["src/a.ts", `// const t = "${FAKE.ghp}";`],
    ["src/a.ts", `  // ${FAKE.privateKey("RSA ")}`],
    ["src/a.ts", '/* password = "hunter2xyz" */'],
    ["src/a.ts", "   * password: hunter2xyz"],
    ["src/a.tsx", `   * @example api_key = "${FAKE.stripeLive}"`],
    ["src/a.ts", `   * ${FAKE.privateKey("RSA ")}`],
    // Regression (#71 review): a JSX comment starts with `{/*` and used to be flagged.
    ["src/Page.tsx", '        {/* password = "hunter2xyz" */}'],
    ["src/Page.tsx", `      {/* const t = "${FAKE.ghp}" */}`],
    [".env", "# PASSWORD=hunter2xyz"],
    [".env", `# AWS_KEY=${FAKE.awsAccessKey}`],
  ])("doesn't flag a secret in a comment in %s: %s", (filename, line) => {
    expect(found(line, filename)).toEqual([]);
  });

  it.each([
    // `#` isn't a JS/TS comment: this is a private class field.
    ["src/a.ts", '  #password = "hunter2xyz";', "password"],
    ["src/a.ts", 'const password = "hunter2xyz"; // TODO', "password"],
    // A `//` inside quotes is part of the string, not a comment.
    ["src/a.ts", 'const url = "https://x.io"; const api_key = "abcd1234efgh5678";', "API key"],
    ["src/a.ts", `const url = "https://x.io"; const t = "${FAKE.ghp}";`, "secret"],
    [".env", "PASSWORD=hunter2xyz # old", "password"],
    // A `#` with no space before it is part of the value.
    [".env", "PASSWORD=hunter2xyz#old", "password"],
  ])("still flags the code before a comment in %s: %s", (filename, line, kind) => {
    expect(found(line, filename)).toEqual([expect.stringContaining(`Potential ${kind} detected`)]);
  });

  // Only `{/*` counts as a JSX comment (#71 review): an object literal isn't one.
  it.each([
    '{ password: "hunter2xyz" }',
    '{password = "hunter2xyz"}',
    '{ /* c */ password: "hunter2xyz" }',
  ])("still flags a secret in braces: %s", (line) => {
    expect(found(line)).toEqual([expect.stringContaining("Potential password detected")]);
  });

  // Decided in #71 (boba): only JS/TS has block comments here. In Markdown a line starting with *
  // is a bullet.
  it.each([`* token: ${FAKE.ghp}`, `{/* token: ${FAKE.ghp} */}`])(
    "still flags a token in README.md: %s",
    (line) => {
      expect(found(line, "README.md")).toEqual(["Potential secret detected: GITHUB_TOKEN"]);
    },
  );

  // Known limits in JS/TS (#71), listed in docs/KNOWN-LIMITATIONS.md.
  describe("known limits", () => {
    it.each([
      ["src/a.ts", '/* x */ password = "hunter2xyz";'],
      ["src/Page.tsx", '      {/* note */} <Field password="hunter2xyz" />'],
    ])("skips code after a block comment on the same line in %s: %s", (filename, line) => {
      expect(found(line, filename)).toEqual([]);
    });

    // As before P12: a // with no space before it isn't a comment, or URLs would be cut off.
    it("flags a secret after a // with no space before it", () => {
      expect(found('const a = 1;// password = "hunter2xyz"')).toEqual([
        expect.stringContaining("Potential password detected"),
      ]);
    });

    // The quote in the regex looks like the start of a string, so the // after it isn't seen.
    it("still scans a comment after a regex with a quote in it", () => {
      expect(found('const re = /\'/; // password = "hunter2xyz"')).toEqual([
        expect.stringContaining("Potential password detected"),
      ]);
    });
  });
});
