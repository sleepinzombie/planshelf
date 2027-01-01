/**
 * @file The table of lines in a comparison, in either layout. Every line is shown as text, never
 * as markup.
 */

import type { ReactElement } from "react";

import { splitRows, type DiffLine, type DiffRow } from "@/lib/diff/diff";
import { MARKER, MARKER_LABEL, ROW_CLASS, type DiffLayout } from "./diff-styles";

/**
 * The row that stands for unchanged lines that are left out.
 * @param props - The component's props.
 * @param props.skipped - How many lines are left out.
 * @returns The row.
 */
const GapRow = ({ skipped }: { skipped: number }): ReactElement => (
  <tr className="bg-raised text-muted">
    <td colSpan={4} className="px-3 py-1">
      {skipped} unchanged {skipped === 1 ? "line" : "lines"}
    </td>
  </tr>
);

/**
 * One side of a row of the side by side view.
 * @param props - The component's props.
 * @param props.line - The line, or null when this side has none.
 * @param props.side - Which side it is.
 * @returns The cells for the line number and the text.
 */
const Half = ({ line, side }: { line: DiffLine | null; side: "old" | "new" }): ReactElement => (
  <>
    <td
      className={`w-10 px-2 text-right text-muted select-none ${line ? ROW_CLASS[line.type] : "bg-raised"}`}
    >
      {side === "old" ? line?.oldNo : line?.newNo}
    </td>
    <td
      className={`w-1/2 px-2 break-words whitespace-pre-wrap ${line ? ROW_CLASS[line.type] : "bg-raised"}`}
    >
      {line && (
        <>
          <span className="sr-only">{MARKER_LABEL[line.type]}</span>
          {line.text}
        </>
      )}
    </td>
  </>
);

/**
 * Renders the lines that differ.
 * @param props - The component's props.
 * @param props.rows - The lines to show, with a few unchanged ones around each change.
 * @param props.layout - Whether to show one column of lines or the two versions side by side.
 * @returns The table.
 * @example
 * <DiffTable rows={rows} layout="split" />
 */
export const DiffTable = ({
  rows,
  layout,
}: {
  rows: readonly DiffRow[];
  layout: DiffLayout;
}): ReactElement => (
  <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
    <table className="w-full border-collapse font-mono text-xs">
      <caption className="sr-only">Lines that differ between the two versions</caption>
      <tbody>
        {layout === "split"
          ? splitRows(rows).map((row, index) =>
              row.type === "gap" ? (
                <GapRow key={`gap-${index}`} skipped={row.skipped} />
              ) : (
                <tr key={`${row.left?.oldNo ?? "-"}:${row.right?.newNo ?? "-"}:${index}`}>
                  <Half line={row.left} side="old" />
                  <Half line={row.right} side="new" />
                </tr>
              ),
            )
          : rows.map((row, index) =>
              row.type === "gap" ? (
                <GapRow key={`gap-${index}`} skipped={row.skipped} />
              ) : (
                <tr key={`${row.oldNo ?? "-"}:${row.newNo ?? "-"}`} className={ROW_CLASS[row.type]}>
                  <td className="w-10 px-2 text-right text-muted select-none">{row.oldNo}</td>
                  <td className="w-10 px-2 text-right text-muted select-none">{row.newNo}</td>
                  <td className="w-4 px-1 select-none">
                    <span aria-hidden="true">{MARKER[row.type]}</span>
                    <span className="sr-only">{MARKER_LABEL[row.type]}</span>
                  </td>
                  <td className="px-2 break-words whitespace-pre-wrap">{row.text}</td>
                </tr>
              ),
            )}
      </tbody>
    </table>
  </div>
);
