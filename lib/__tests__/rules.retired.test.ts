/**
 * Retired rules. R006 (CI/CD workflow modified) and R011 (infrastructure changes) were removed in
 * P19 (user, 2026-12-03: "because we decided to focus on JS/TS we're not going to bother with CI
 * config at all"). CI and infrastructure files get no finding of their own, but R007 still scans
 * them for secrets and R009 still flags a Dockerfile. Their Affected Areas: areas.test.ts.
 */
import { describe, expect, it } from "vitest";
import { analyzeDiff } from "@/lib/diff/core";
import { RISK_RULES } from "@/lib/diff/util/risk-scoring";
import { FAKE, file, pathRuleIds } from "./fixtures/rules";

/** [ruleId, severity] of every finding for one added line in one file. */
const findingsFor = (filename: string, line: string) =>
  analyzeDiff([file({ filename, patch: `@@ -1 +1,2 @@\n x\n+${line}` })]).aggregate.findings.map(
    (p) => [p.ruleId, p.severity],
  );

const KEY = FAKE.awsAccessKey;

// [file, an ordinary added line, the same file with an AWS key added]
const CI_AND_INFRA: [string, string, string][] = [
  [".github/workflows/ci.yml", "      - run: npm test", `          AWS_ACCESS_KEY_ID: ${KEY}`],
  [".gitlab-ci.yml", "  script: npm test", `  AWS_ACCESS_KEY_ID: ${KEY}`],
  [".circleci/config.yml", "      - run: npm test", `          AWS_ACCESS_KEY_ID: ${KEY}`],
  ["Jenkinsfile", "    sh 'npm test'", `    env.AWS_ACCESS_KEY_ID = '${KEY}'`],
  ["docker-compose.yml", "    image: node:22", `      AWS_ACCESS_KEY_ID: ${KEY}`],
  ["main.tf", 'resource "aws_s3_bucket" "logs" {}', `  access_key = "${KEY}"`],
  ["infra/prod.tfvars", 'region = "eu-west-1"', `access_key = "${KEY}"`],
  ["k8s/app.yaml", "  replicas: 2", `        value: ${KEY}`],
  ["charts/app/values.yaml", "replicaCount: 2", `awsAccessKeyId: ${KEY}`],
];

describe("R006 and R011 are retired (P19)", () => {
  it("leaves both out of the rule table", () => {
    expect(Object.keys(RISK_RULES)).not.toContain("R006");
    expect(Object.keys(RISK_RULES)).not.toContain("R011");
  });

  it.each(CI_AND_INFRA)("gives an ordinary change to %s no finding", (filename, line) => {
    expect(findingsFor(filename, line)).toEqual([]);
  });

  it.each(CI_AND_INFRA)("gives %s no finding when it is removed", (filename) => {
    expect(pathRuleIds(filename, "removed")).toEqual([]);
  });

  it.each(CI_AND_INFRA)("still flags an AWS key added to %s (R007)", (filename, _, secret) => {
    expect(findingsFor(filename, secret)).toEqual([["R007", "critical"]]);
  });
});

describe("a Dockerfile after P19: R009 only, plus R007 for a secret", () => {
  it("flags an ordinary change by its name alone (R009 path rule)", () => {
    expect(findingsFor("Dockerfile", "RUN npm ci")).toEqual([["R009", "high"]]);
  });

  it("still flags ENV NODE_ENV=production (R009 content rule)", () => {
    expect(findingsFor("Dockerfile", "ENV NODE_ENV=production")).toEqual([
      ["R009", "high"],
      ["R009", "high"],
    ]);
  });

  it("still flags an AWS key added to it (R007)", () => {
    expect(findingsFor("Dockerfile", `ENV AWS_ACCESS_KEY_ID=${KEY}`).sort()).toEqual([
      ["R007", "critical"],
      ["R009", "high"],
    ]);
  });
});
