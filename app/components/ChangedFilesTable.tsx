import { type CSSProperties, Fragment } from "react";
import type { PRAnalysisResponse } from "@/lib/types/pr/metadata";
import type { ChangedFilesTableProps } from "@/types/ui/components";
import type { ChangedFileRow } from "@/types/ui/report";
import { isUnchangedFile } from "./_lib/change-summary";
import {
  DEFAULT_STATUS_STYLE,
  FALLBACK_FILE_TYPE,
  FILE_TYPE_LABELS,
  STATUS_STYLES,
} from "./_lib/file-display";
import { severityRank } from "./_lib/severity";
import { FileSeverityCell } from "./severity/FileSeverityCell";

const toRows = ({ changedFiles, analysis }: PRAnalysisResponse): ChangedFileRow[] => {
  const unscanned = new Map(analysis.unscannedFiles.map((f) => [f.filename, f.reason]));
  const visibleFiles = changedFiles.filter((file) => !isUnchangedFile(file));
  const rows: ChangedFileRow[] = visibleFiles.map(({ filename, status, additions, deletions }) => ({
    filename,
    status,
    additions,
    deletions,
    type: analysis.fileTypes[filename] ?? FALLBACK_FILE_TYPE,
    severity: analysis.aggregate.fileSeverity[filename] ?? "none",
    unscannedReason: unscanned.get(filename) ?? null,
  }));
  return rows.sort(
    (a, b) =>
      severityRank(a.severity) - severityRank(b.severity) || a.filename.localeCompare(b.filename),
  );
};

type RowsProps = { rows: ChangedFileRow[] };

const statusClass = (status: string) =>
  `rounded border px-2 py-0.5 text-xs ${STATUS_STYLES[status] ?? DEFAULT_STATUS_STYLE}`;

function LineCounts({ row }: { row: ChangedFileRow }) {
  return (
    <>
      <span className="text-emerald-400">+{row.additions}</span>{" "}
      <span className="text-red-400">−{row.deletions}</span>
    </>
  );
}

const PATH_CELL = "file whitespace-nowrap py-2.5 pr-4 font-mono text-zinc-200";

// D1c: the folder and "/name" in separate spans. --n (the length of "/name") lets the
// CSS in globals.css cut the folder, never the file name. Root files have no folder.
function PathCell({ filename }: { filename: string }) {
  const slash = filename.lastIndexOf("/");
  if (slash < 0) {
    return (
      <td className={PATH_CELL} title={filename}>
        <span className="name">{filename}</span>
      </td>
    );
  }
  const name = filename.slice(slash);
  return (
    <td className={PATH_CELL} title={filename} style={{ "--n": name.length } as CSSProperties}>
      <span className="dir">{filename.slice(0, slash)}</span>
      <span className="name">{name}</span>
    </td>
  );
}

// Phone list only: a line may break after each "/".
function BreakablePath({ filename }: { filename: string }) {
  // RX-066: the position right after each `/`, so the split keeps the `/` on the part before it.
  //   Matches: `.github/workflows/ci.yml` (2 positions)  (ChangedFilesTable.list.test.tsx)
  //   Doesn't match: `README.md` (no test)
  const parts = filename.split(/(?<=\/)/);
  let prefix = "";
  return parts.map((part, i) => {
    prefix += part;
    return (
      <Fragment key={prefix}>
        {part}
        {i < parts.length - 1 && <wbr />}
      </Fragment>
    );
  });
}

function FilesTable({ rows }: RowsProps) {
  return (
    <div className="-mx-6 hidden overflow-x-auto px-6 min-[641px]:block">
      <table className="w-full text-left text-sm">
        <thead className="border-zinc-800 border-b text-xs text-faint uppercase tracking-wide">
          <tr>
            <th scope="col" className="py-2 pr-4 font-medium">
              File
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Type
            </th>
            <th scope="col" className="py-2 pr-4 font-medium">
              Status
            </th>
            <th scope="col" className="py-2 pr-4 text-right font-medium">
              Lines
            </th>
            <th scope="col" className="py-2 font-medium">
              Severity
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800/70">
          {rows.map((row) => (
            <tr key={row.filename} className="hover:bg-zinc-800/30">
              <PathCell filename={row.filename} />
              <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-400">
                {FILE_TYPE_LABELS[row.type]}
              </td>
              <td className="py-2.5 pr-4">
                <span className={statusClass(row.status)}>{row.status}</span>
              </td>
              <td className="whitespace-nowrap py-2.5 pr-4 text-right font-mono text-xs tabular-nums">
                <LineCounts row={row} />
              </td>
              <td className="py-2.5">
                <FileSeverityCell row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FilesList({ rows }: RowsProps) {
  return (
    <ul aria-label="Changed files" className="changed-files min-[641px]:hidden">
      {rows.map((row) => (
        <li key={row.filename} className="border-zinc-800/70 border-b py-2.5 last:border-b-0">
          <p className="mb-1.5 font-mono text-sm text-zinc-200 [overflow-wrap:anywhere]">
            <BreakablePath filename={row.filename} />
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm">
            <span>
              <span className="sr-only">Status: </span>
              <span className={statusClass(row.status)}>{row.status}</span>
            </span>{" "}
            <span className="text-faint text-xs">
              <span className="sr-only">Type: </span>
              {FILE_TYPE_LABELS[row.type]}
            </span>{" "}
            <span className="font-mono text-xs tabular-nums">
              <span className="sr-only">Lines: </span>
              <LineCounts row={row} />
            </span>{" "}
            <span className="ml-auto">
              <span className="sr-only">Severity: </span>
              <FileSeverityCell row={row} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

// Above 640 px the table, at 640 px and below the list (D1c). Only the two wrappers are
// hidden; table elements keep their display, so both layouts stay native markup.
export function ChangedFilesTable({ analysis }: ChangedFilesTableProps) {
  const rows = toRows(analysis);

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-6 backdrop-blur-sm">
      <h2 className="mb-4 font-semibold text-cyan-300 text-lg">Changed files ({rows.length})</h2>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-faint">No changed files found</p>
      ) : (
        <>
          <FilesTable rows={rows} />
          <FilesList rows={rows} />
        </>
      )}
    </section>
  );
}
