import type { CategoryAnalysis, CodeAnalysis, SecretAnalysis } from '../pr/metadata'

// The per-file reports are built only to make `aggregate`; they aren't in the response.
export interface AggregateArgs {
  secretReports: SecretAnalysis[]
  categoryReports: CategoryAnalysis[]
  codeReports: CodeAnalysis[]
}
