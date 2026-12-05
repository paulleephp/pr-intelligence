import { statusClass } from "../_lib/file-display";
import { CARD, CARD_TITLE, LABEL } from "../_lib/surfaces";
import { Sk, SkSeverity } from "./Sk";

const HEADINGS = ["4ch", "5ch", "6ch", "5.1ch", "8ch"];

const PATHS = ["18ch", "14ch", "26ch", "22ch", "16ch"];

const PHONE_PATHS = PATHS.slice(0, 3);

const CELL = "whitespace-nowrap py-2.5 pr-4";

function SkStatus() {
  return (
    <span className={statusClass("changed")}>
      <Sk w="7ch" />
    </span>
  );
}

// The same two layouts as ChangedFilesTable: a table above 640 px, a list at 640 px and below.
export function FilesSkeleton() {
  return (
    <section className={CARD}>
      <p className={CARD_TITLE}>
        <Sk w="13ch" />
      </p>
      <table className="hidden w-full text-left min-[641px]:table">
        <thead className={`border-border border-b ${LABEL}`}>
          <tr>
            {HEADINGS.map((width) => (
              <td key={width} className="py-2 pr-4 first:pl-3 last:pr-3">
                <Sk w={width} />
              </td>
            ))}
          </tr>
        </thead>
        <tbody>
          {PATHS.map((width) => (
            <tr key={width} className="odd:bg-inset">
              <td className={`file pl-3 font-mono ${CELL}`}>
                <Sk w={width} />
              </td>
              <td className={CELL}>
                <Sk w="7ch" />
              </td>
              <td className={CELL}>
                <SkStatus />
              </td>
              <td className={`font-mono ${CELL}`}>
                <Sk w="7ch" />
              </td>
              <td className="whitespace-nowrap py-2.5 pr-3">
                <SkSeverity />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="min-[641px]:hidden">
        {PHONE_PATHS.map((width) => (
          <div key={width} className="px-2 py-2.5 odd:bg-inset">
            <p className="mb-1.5 font-mono">
              <Sk w={width} />
            </p>
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 text-xs">
              <SkStatus />
              <Sk w="7ch" />
              <SkSeverity />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
