import type { CategoryAnalysis, CodeAnalysis, PRAnalysis, SecretAnalysis } from '../pr/metadata'

// The per-file reports are built only to make `aggregate`; they aren't in the response (S7.2-T5).
export interface AggregateArgs {
  secretReports: SecretAnalysis[]
  categoryReports: CategoryAnalysis[]
  codeReports: CodeAnalysis[]
  reviewSize?: PRAnalysis['reviewSize']
}
