import type { AggregateArgs } from '../types/diff/aggregator'
import type { Pattern, PatternSeverity } from '../types/diff/pattern'
import type {
  CategoryAnalysis,
  CodeAnalysis,
  PRAggregate,
  RuleCount,
  SecretAnalysis,
  SeverityCounts,
} from '../types/pr/metadata'
import { RISK_RULES, SEVERITY_RANK } from './util/risk-scoring'

const emptySeverityCounts = (): SeverityCounts => ({ low: 0, medium: 0, high: 0, critical: 0 })

const isPattern = (p: Pattern | null): p is Pattern => p !== null

// Each finding with its id: <ruleId>:<filename>, then :<line> when the finding has a line.
//   e.g. `R002:src/auth.ts:42`, or `R001:src/auth/login.ts` for a path rule.
const addFindingIds = (patterns: readonly Pattern[]): Pattern[] => {
  const findings: Pattern[] = []
  for (const pattern of patterns) {
    let id = `${pattern.ruleId}:${pattern.filename}`
    if (pattern.line) {
      id = `${id}:${pattern.line}`
    }
    findings.push({ ...pattern, id })
  }
  return findings
}

const higherSeverity = (a: PatternSeverity | null, b: PatternSeverity): PatternSeverity =>
  a && SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b

const flattenSecretPatterns = (reports: SecretAnalysis[]): Pattern[] =>
  reports.flatMap((r) => [r.secret, r.apiKey, r.password, r.ssh].filter(isPattern))

const flattenCategoryPatterns = (reports: CategoryAnalysis[]): Pattern[] =>
  reports.flatMap((r) => r.category)

const flattenCodePatterns = (reports: CodeAnalysis[]): Pattern[] =>
  reports.flatMap((r) =>
    [
      r.authPatterns,
      r.passwordHashingPatterns,
      r.cryptoAlgoPatterns,
      r.unsafeNavigation,
      r.dangerousCodeCalls,
    ].filter(isPattern),
  )

const countRules = (findings: Pattern[], prRules: RuleCount[]): RuleCount[] => {
  const counts = new Map<string, RuleCount>()
  for (const { ruleId, severity } of findings) {
    const existing = counts.get(ruleId)
    if (existing) {
      existing.count++
      continue
    }
    const rule = RISK_RULES[ruleId as keyof typeof RISK_RULES]
    const condition = rule?.condition ?? ruleId
    counts.set(ruleId, { ruleId, condition, severity, count: 1 })
  }
  return [...counts.values(), ...prRules].sort(
    (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || b.count - a.count,
  )
}

// R008 is about the whole PR (S7-T26): it counts in the totals, the rule counts and the overall
// severity, but isn't in `findings` or the per-file severities, since no file carries it.
const getPrRules = (reviewSize: AggregateArgs['reviewSize']): RuleCount[] => {
  const severity = reviewSize?.severity
  if (!severity) return []
  return [{ ruleId: 'R008', condition: RISK_RULES.R008.condition, severity, count: 1 }]
}

export const aggregateData = ({
  secretReports,
  categoryReports,
  codeReports,
  reviewSize,
}: AggregateArgs): PRAggregate => {
  const secretPatterns = flattenSecretPatterns(secretReports)
  const categoryPatterns = flattenCategoryPatterns(categoryReports)
  const codePatterns = flattenCodePatterns(codeReports)
  const findings = addFindingIds([...secretPatterns, ...categoryPatterns, ...codePatterns])

  const severityCounts = emptySeverityCounts()
  const fileSeverity: Record<string, PatternSeverity> = {}
  let overallSeverity: PatternSeverity | null = null

  for (const { severity, filename } of findings) {
    severityCounts[severity]++
    fileSeverity[filename] = higherSeverity(fileSeverity[filename] ?? null, severity)
    overallSeverity = higherSeverity(overallSeverity, severity)
  }

  const prRules = getPrRules(reviewSize)
  for (const { severity } of prRules) {
    severityCounts[severity]++
    overallSeverity = higherSeverity(overallSeverity, severity)
  }

  const fileSeverityCounts = emptySeverityCounts()
  for (const severity of Object.values(fileSeverity)) {
    fileSeverityCounts[severity]++
  }

  const ruleCounts = countRules(findings, prRules)
  const totalFindings = findings.length + prRules.length

  return {
    findings,
    totalFindings,
    severityCounts,
    ruleCounts,
    fileSeverity,
    fileSeverityCounts,
    overallSeverity,
  }
}
