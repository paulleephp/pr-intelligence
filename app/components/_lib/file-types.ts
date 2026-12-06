import type { FileType } from "@/lib/types/diff/file";
import type { PRAnalysisResponse } from "@/lib/types/pr/metadata";
import type { FileTypeRow } from "@/types/ui/report";
import { isUnchangedFile } from "./change-summary";
import { FALLBACK_FILE_TYPE, FILE_TYPE_LABELS } from "./file-display";

// Tie order (D11): the order of FILE_TYPE_LABELS, Frontend first.
const TYPE_ORDER = Object.keys(FILE_TYPE_LABELS) as FileType[];

/**
 * Changed files and lines per file type, most files first, types with no files left out.
 * Unchanged files don't count; unscanned ones do, so the counts add up to "files changed".
 */
export function buildFileTypeRows({ changedFiles, analysis }: PRAnalysisResponse): FileTypeRow[] {
  const rows = new Map<FileType, FileTypeRow>();

  for (const file of changedFiles) {
    if (isUnchangedFile(file)) continue;
    const type = analysis.fileTypes[file.filename] ?? FALLBACK_FILE_TYPE;
    const row = rows.get(type) ?? { type, files: 0, additions: 0, deletions: 0 };
    row.files += 1;
    row.additions += file.additions;
    row.deletions += file.deletions;
    rows.set(type, row);
  }

  return [...rows.values()].sort(
    (a, b) => b.files - a.files || TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type),
  );
}
