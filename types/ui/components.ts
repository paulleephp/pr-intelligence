import type {
  ButtonHTMLAttributes,
  Dispatch,
  HTMLAttributes,
  ReactNode,
  Ref,
  SetStateAction,
} from 'react'
import type { BlastRadius, BlastRadiusLevel } from '@/lib/types/diff/blast-radius'
import type { FileToReview } from '@/lib/types/diff/files-to-review'
import type { Pattern, PatternSeverity } from '@/lib/types/diff/pattern'
import type { ReviewSize } from '@/lib/types/diff/review-size'
import type { PrChangeSummary } from '@/lib/types/diff/summary'
import type { RepositoryInfo } from '@/lib/types/github/repository'
import type {
  PRAggregate,
  PRAnalysisResponse,
  RuleCount,
  UnscannedFile,
} from '@/lib/types/pr/metadata'
import type {
  ChangedFileRow,
  CheckKind,
  CheckRow,
  FileSeverity,
  LookRow,
  PRReport,
  SampleAnalysis,
  SeverityCountMap,
} from './report'

export interface StatTileProps {
  label: ReactNode
  value: ReactNode
  tone?: string
  hint?: ReactNode
  /** Phones: label and value on one line (the landing page's sample, D9). */
  inline?: boolean
  /** Where the tile sits in its grid (the summary's 5 / 3 + 2 / 2 + 2 + 1, D35). */
  className?: string
}

export interface SkProps {
  /** CSS width of the block, e.g. "12ch". */
  w: string
}

export interface LoadingLayerProps {
  /** The results are in: fade out, then call onGone. */
  done: boolean
  onGone: () => void
}

export interface SeverityBadgeProps {
  severity: FileSeverity
  label?: string
}

export interface SeverityBarProps {
  counts: SeverityCountMap
  order: readonly FileSeverity[]
  ariaLabel: string
  /** Column gap of the legend; the landing page's sample uses a tighter one (D9). */
  legendGap?: string
}

export interface FileSeverityCellProps {
  row: ChangedFileRow
}

export interface ChangedFilesTableProps {
  analysis: PRAnalysisResponse
}

export interface FilesBySeverityProps {
  analysis: PRAnalysisResponse
}

export interface LineChangesCardProps {
  summary: PrChangeSummary
}

export interface ProjectInfoProps {
  repository: RepositoryInfo
}

export interface BlastRadiusSectionProps {
  analysis: PRAnalysisResponse
}

export interface PRResultsProps {
  report: PRReport | null
  loading: boolean
}

export interface PRReportProps {
  report: PRReport
}

export interface PRSummaryProps {
  report: PRReport
}

export interface AffectedAreasProps {
  analysis: PRAnalysisResponse
}

export interface RiskIndicatorProps {
  aggregate: PRAggregate
  /** The PR on GitHub, for R02's links to each file's diff (D28). */
  prUrl?: string
  /** Changed files that weren't scanned; mentioned only when there are no findings. */
  unscanned?: readonly UnscannedFile[]
}

export interface NoFindingsProps {
  unscanned: readonly UnscannedFile[]
}

export interface LineChangesProps {
  summary: PrChangeSummary
}

export interface PRFormProps {
  url: string
  setUrl: Dispatch<SetStateAction<string>>
  loading: boolean
  /** Only the button waits; the input can be edited. */
  paused?: boolean
  error: string | null
  onAnalyze: (url: string) => void
  /** Focus the input when the form comes back (after an error or "Analyze another PR"). */
  focusOnMount?: boolean
}

export interface PRLineProps {
  ref?: Ref<HTMLDivElement>
  /** The submitted URL; the line names its repository and PR number. */
  url: string
  /** Results or the no-findings result are shown: offer "Analyze another PR". */
  complete: boolean
  onAnalyzeAnother: () => void
}

export interface BlastRadiusDetailsProps {
  blastRadius: BlastRadius
}

/** What `useHelpPopup` hands to the help button and its popup (S7-T7). */
export interface HelpPopupState {
  open: boolean
  popupId: string
  buttonProps: Pick<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onClick' | 'onFocus' | 'onBlur' | 'onMouseEnter' | 'onMouseLeave'
  > & { ref: Ref<HTMLButtonElement> }
  popupProps: Pick<HTMLAttributes<HTMLDivElement>, 'onMouseEnter' | 'onMouseLeave'> & {
    ref: Ref<HTMLDivElement>
  }
}

/** A column of the results grid from 1024 px (S7.4-T1). */
export type ResultsColumn = 'left' | 'right'

/** What `useShorterColumn` hands to the results grid (S7.4-T1): its two columns and the choice. */
export interface ShorterColumnState {
  /** The column the moving card (Files by type) goes at the end of. */
  column: ResultsColumn
  leftRef: Ref<HTMLDivElement>
  rightRef: Ref<HTMLDivElement>
}

export interface HelpProps {
  help: HelpPopupState
}

export interface LevelBadgeProps {
  level: BlastRadiusLevel
}

export interface MetricRowProps {
  label: string
  level?: BlastRadiusLevel
  /** The value on its own full-width line at 640 px and below and from 1024 to 1279 px
   *  (Largest file); only when there is a level badge. */
  wide?: boolean
  children: ReactNode
}

export interface ModuleListProps {
  modules: readonly string[]
}

export interface FilesByTypeProps {
  analysis: PRAnalysisResponse
}

export interface FileSeverityBarsProps {
  /** Files per severity, "none" included. */
  counts: SeverityCountMap
}

export interface SampleCardProps {
  sample: SampleAnalysis
}

export interface SampleDotProps {
  /** Name for screen readers, e.g. "Sample 1 of 3: High risk". */
  label: string
  /** The sample this dot opens is the one in view. */
  current: boolean
  onSelect: () => void
}

export interface SampleDotsProps {
  /** The index of the sample in view. */
  current: number
  /** The dots need the script; without it they stay hidden and the row can still be swiped. */
  ready: boolean
  onSelect: (index: number) => void
}

export interface ReviewSizeTileProps {
  reviewSize: ReviewSize
  className?: string
}

export interface SeverityGroupProps {
  level: PatternSeverity
  aggregate: PRAggregate
  prUrl?: string
}

export interface RuleRowProps {
  rule: RuleCount
  findings: readonly Pattern[]
  prUrl?: string
}

export interface FilesToLookAtProps {
  filesToReview: readonly FileToReview[]
}

export interface LookRowsProps {
  rows: readonly LookRow[]
  /** The tags beside each path: every kind, or in a group the ones the group doesn't say. */
  tags: (row: LookRow) => string[]
}

export interface BreakablePathProps {
  filename: string
}

export interface StartCutPathProps {
  path: string
  /** On phones (640 px and below) the full path wraps instead; cut only above that. */
  wrapOnPhone?: boolean
  className?: string
}

export interface NotScannedNoteProps {
  files: readonly UnscannedFile[]
}

export interface CheckFilesProps {
  /** One rule's findings, each with its removed/changed marker (R02, D27). */
  findings: readonly Pattern[]
  /** The PR on GitHub; each file name links to its diff there (D28). Plain names without it. */
  prUrl?: string
}

export interface CheckKeyProps {
  /** The kinds of change this rule's findings have; the sentence explains only their signs (D29). */
  kinds: ReadonlySet<CheckKind>
  /** Whether the file names link to GitHub, so the sentence can say so. */
  linked: boolean
}

export interface CheckPathProps {
  filename: string
  /** The file in the PR's diff; plain text without it. */
  href?: string
}

export interface CheckRowsProps {
  rows: readonly CheckRow[]
}
