import type { NotScannedNoteProps } from '@/types/ui/components'
import { describeUnscannedReasons, NOT_SCANNED_LABEL } from '../_lib/file-display'
import { pluralize } from '../_lib/format'

/** Under Files by severity, on a result and on the landing samples (D19, S7-T32). */
export function NotScannedNote({ files }: NotScannedNoteProps) {
  if (files.length === 0) {
    return null
  }

  return (
    <p className="mt-3 text-faint">
      {`${NOT_SCANNED_LABEL}: ${pluralize(files.length, 'file')} (${describeUnscannedReasons(files)})`}
    </p>
  )
}
