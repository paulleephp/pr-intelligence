// biome-ignore-all lint/a11y/noRedundantRoles: the mobile layout sets display block/grid on the table parts, which drops their implicit roles in some browsers; the explicit roles keep them.
import { Fragment } from "react";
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

// Long paths wrap after a "/" on a phone, not mid-name. Each segment keeps its trailing "/";
// the path up to and including it is a unique key.
const breakablePath = (path: string) => {
  let prefix = "";
  return path.split(/(?<=\/)/).map((segment) => {
    prefix += segment;
    return (
      <Fragment key={prefix}>
        {segment}
        {segment.endsWith("/") && <wbr />}
      </Fragment>
    );
  });
};

// Below 640 px each row becomes a two-line card (D1b, design/analysis.html): the path, then
// status, type, lines and severity, so severity shows without scrolling sideways. The header
// stays in the accessibility tree (visually hidden), and explicit roles keep the table semantics
// that `display: grid` on a row drops in some browsers.
export function ChangedFilesTable({ analysis }: ChangedFilesTableProps) {
  const rows = toRows(analysis);

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-6 backdrop-blur-sm max-sm:p-4">
      <h2 className="mb-4 font-semibold text-cyan-300 text-lg">Changed files ({rows.length})</h2>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-faint">No changed files found</p>
      ) : (
        <div className="-mx-6 max-sm:-mx-4 overflow-x-auto px-6 max-sm:px-4">
          <table
            role="table"
            className="w-full min-w-[36rem] text-left text-sm max-sm:block max-sm:min-w-0"
          >
            <thead
              role="rowgroup"
              className="border-zinc-800 border-b text-faint text-xs uppercase tracking-wide max-sm:sr-only"
            >
              <tr role="row">
                <th role="columnheader" scope="col" className="py-2 pr-4 font-medium">
                  File
                </th>
                <th role="columnheader" scope="col" className="py-2 pr-4 font-medium">
                  Type
                </th>
                <th role="columnheader" scope="col" className="py-2 pr-4 font-medium">
                  Status
                </th>
                <th role="columnheader" scope="col" className="py-2 pr-4 text-right font-medium">
                  Lines
                </th>
                <th role="columnheader" scope="col" className="py-2 font-medium">
                  Severity
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-zinc-800/70 max-sm:block">
              {rows.map((row) => (
                <tr
                  key={row.filename}
                  role="row"
                  className="hover:bg-zinc-800/30 max-sm:grid max-sm:grid-cols-[auto_auto_1fr_auto] max-sm:items-center max-sm:gap-x-2.5 max-sm:gap-y-1.5 max-sm:py-2.5"
                >
                  <td
                    role="cell"
                    className="max-w-[18rem] py-2.5 pr-4 max-sm:order-1 max-sm:col-span-full max-sm:max-w-none max-sm:p-0"
                  >
                    <span
                      className="block truncate font-mono text-zinc-200 max-sm:whitespace-normal max-sm:break-words"
                      title={row.filename}
                    >
                      {breakablePath(row.filename)}
                    </span>
                  </td>
                  <td
                    role="cell"
                    className="py-2.5 pr-4 text-zinc-400 max-sm:order-3 max-sm:p-0 max-sm:text-xs"
                  >
                    {FILE_TYPE_LABELS[row.type]}
                  </td>
                  <td role="cell" className="py-2.5 pr-4 max-sm:order-2 max-sm:p-0">
                    <span
                      className={`rounded border px-2 py-0.5 text-xs ${STATUS_STYLES[row.status] ?? DEFAULT_STATUS_STYLE}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td
                    role="cell"
                    className="whitespace-nowrap py-2.5 pr-4 text-right font-mono text-xs tabular-nums max-sm:order-4 max-sm:p-0 max-sm:text-left"
                  >
                    <span className="text-emerald-400">+{row.additions}</span>{" "}
                    <span className="text-red-400">−{row.deletions}</span>
                  </td>
                  <td
                    role="cell"
                    className="py-2.5 max-sm:order-5 max-sm:justify-self-end max-sm:p-0"
                  >
                    <FileSeverityCell row={row} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
