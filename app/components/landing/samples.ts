import type { SampleAnalysis } from "@/types/ui/report";

// Made-up PRs for the landing page's sample (D9). The counts come from invented PRs run
// through the real analyzeDiff, so they add up: findings per level total the findings,
// files per level total the changed files. No real repository, person or company.
export const SAMPLES: readonly SampleAnalysis[] = [
  {
    // 8 files, 5 findings: R015; R001 twice and R003; R005.
    kind: "findings",
    title: "Add password reset by email",
    dotLabel: "High risk",
    overallSeverity: "high",
    severityCounts: { critical: 0, high: 1, medium: 3, low: 1 },
    filesBySeverity: { critical: 0, high: 1, medium: 3, low: 1, none: 3 },
  },
  {
    // 9 files, 5 findings: R007; R012 and R015; R003; R005.
    kind: "findings",
    title: "Add checkout payments",
    dotLabel: "Critical risk",
    overallSeverity: "critical",
    severityCounts: { critical: 1, high: 2, medium: 1, low: 1 },
    filesBySeverity: { critical: 1, high: 2, medium: 1, low: 1, none: 4 },
  },
  {
    kind: "no-findings",
    title: "Fix typos on the help page",
    dotLabel: "No risks",
    filesChanged: 3,
    linesChanged: 7,
  },
];
