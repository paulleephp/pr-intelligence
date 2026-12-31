import type { CategoryAnalysis, CodeAnalysis, SecretAnalysis } from '../pr/metadata'

// The per-file reports are built only to make `aggregate`; they aren't in the response (S7.2-T5).
export interface AggregateArgs {
  secretReports: SecretAnalysis[]
  categoryReports: CategoryAnalysis[]
  codeReports: CodeAnalysis[]
}
