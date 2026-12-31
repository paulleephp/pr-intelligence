import { RULE_IDS } from '@/lib/shared/rule-ids'
import type { CategorizerArg } from '@/lib/types/diff/categorize'
import type { Pattern } from '@/lib/types/diff/pattern'
import type { CategoryAnalysis } from '@/lib/types/pr/metadata'
import { CHANGED_STATUSES, DELETED_STATUSES } from './constants/file'
import { JS_TS_FILE_PATTERN } from './regex/file'
import { AUTH_PATHS, SECURITY_PATHS } from './regex/paths'
import { isTestOrFixture } from './util/file-kind'
import { RISK_RULES, type RiskRuleId } from './util/risk-scoring'

const buildFinding = (ruleId: RiskRuleId, filename: string, message: string): Pattern => ({
  ruleId,
  severity: RISK_RULES[ruleId].severity,
  filename,
  message,
})

const matchesAny = (filename: string, patterns: readonly RegExp[]): boolean =>
  patterns.some((pattern) => pattern.test(filename))

const isChanged = (status: string): boolean => CHANGED_STATUSES.includes(status)

export const getCategoryReport = ({
  filename: rawFilename,
  status,
}: CategorizerArg): CategoryAnalysis => {
  // Path rules are findings for JS/TS files only. Other files go on the files-to-review list.
  if (!JS_TS_FILE_PATTERN.test(rawFilename)) {
    return { filename: rawFilename, category: [] }
  }

  const filename = `/${rawFilename.toLowerCase()}`
  const casedPath = `/${rawFilename}`

  const detections = [
    detectAuthChanges({ filename: casedPath, status }),
    detectSecurityChanges({ filename: casedPath, status }),
    detectTestChanges({ filename, status }),
  ]

  const category: Pattern[] = detections
    .filter((d): d is Pattern => !!d)
    .map((d) => ({ ...d, filename: rawFilename }))

  return {
    filename: rawFilename,
    category,
  }
}

export const detectAuthChanges = ({ filename, status }: CategorizerArg): Pattern | null =>
  isChanged(status) && matchesAny(filename, AUTH_PATHS)
    ? buildFinding(RULE_IDS.AUTH_FILES, filename, 'Potential auth change detected')
    : null

export const detectSecurityChanges = ({ filename, status }: CategorizerArg): Pattern | null =>
  isChanged(status) && matchesAny(filename, SECURITY_PATHS)
    ? buildFinding(RULE_IDS.SECURITY_PATH, filename, 'Security change detected')
    : null

export const detectTestChanges = ({ filename, status }: CategorizerArg): Pattern | null =>
  DELETED_STATUSES.includes(status) && isTestOrFixture(filename)
    ? buildFinding(RULE_IDS.TESTS_REMOVED, filename, 'Test removal detected')
    : null
