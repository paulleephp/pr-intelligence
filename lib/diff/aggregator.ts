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
import { withFindingId } from './util/finding-id'
import { RISK_RULES, SEVERITY_RANK } from './util/risk-scoring'

const emptySeverityCounts = (): SeverityCounts => ({ low: 0, medium: 0, high: 0, critical: 0 })

const isPattern = (p: Pattern | null): p is Pattern => p !== null

const higherSeverity = (a: PatternSeverity | null, b: PatternSeverity): PatternSeverity =>
  a && SEVERITY_RANK[a] >= SEVERITY_RANK[b] ? a : b

const flattenSecretPatterns = (reports: SecretAnalysis[]): Pattern[] =>
  reports.flatMap((r) => [r.secret, r.apiKey, r.password, r.ssh].filter(isPattern))

const flattenCategoryPatterns = (reports: CategoryAnalysis[]): Pattern[] =>
  reports.flatMap((r) => r.category)

const flattenCodePatterns = (reports: CodeAnalysis[]): Pattern[] =>
  reports.flatMap((r) => [
    ...r.authPatterns,
    ...[
      r.passwordHashingPatterns,
      r.cryptoAlgoPatterns,
      r.unsafeNavigation,
      r.dangerousCodeCalls,
      r.fixedOAuthState,
      r.tlsChecksOff,
      r.sqlFromStrings,
      r.unverifiedJwt,
      r.failOpenCatch,
      r.weakRandomSecret,
      r.openCors,
    ].filter(isPattern),
  ])

// The summary counts a rule once per file (S7.2-T17, D28): 80 removed checks in 20 files are 20,
// so one refactor doesn't outweigh everything else. `findings` keeps every check.
const firstPerRuleAndFile = (findings: Pattern[]): Pattern[] => {
  const seen = new Set<string>()
  return findings.filter(({ ruleId, filename }) => {
    const key = `${ruleId}:${filename}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// Each rule's count of files, with `findingCount` when the rule has more findings than files.
const countRules = (findings: Pattern[], perFile: Pattern[], prRules: RuleCount[]): RuleCount[] => {
  const counts = new Map<string, RuleCount>()
  for (const { ruleId, severity } of perFile) {
    const existing = counts.get(ruleId)
    if (existing) {
      existing.count++
      continue
    }
    const rule = RISK_RULES[ruleId as keyof typeof RISK_RULES]
    const condition = rule?.condition ?? ruleId
    counts.set(ruleId, { ruleId, condition, severity, count: 1 })
  }
  for (const ruleCount of counts.values()) {
    const findingCount = findings.filter(({ ruleId }) => ruleId === ruleCount.ruleId).length
    if (findingCount !== ruleCount.count) ruleCount.findingCount = findingCount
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
  const findings = [...secretPatterns, ...categoryPatterns, ...codePatterns].map(withFindingId)

  const severityCounts = emptySeverityCounts()
  const fileSeverity: Record<string, PatternSeverity> = {}
  let overallSeverity: PatternSeverity | null = null

  const perFile = firstPerRuleAndFile(findings)
  for (const { severity, filename } of perFile) {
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

  const ruleCounts = countRules(findings, perFile, prRules)
  const totalFindings = perFile.length + prRules.length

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
