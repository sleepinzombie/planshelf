/**
 * @file The comparison of two versions of a file: the lines that were added and removed, with a
 * few unchanged lines around each change. Every line is shown as text, never as markup.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/reader/types";
import { splitRows, type DiffLine, type DiffRow } from "./diff";
import { formatWhen } from "@/lib/format/date";
import { compareHref, historyHref, versionHref } from "@/lib/navigation/hrefs";

import { PageHeader } from "@/components/ui/page-header";

const ROW_CLASS = {
  same: "",
  add: "bg-ok/10",
  remove: "bg-bad/10",
} as const;

/** How the two versions are laid out: one column of lines, or the old version beside the new. */
export type DiffLayout = "unified" | "split";

const MARKER = { same: " ", add: "+", remove: "-" } as const;

const MARKER_LABEL = { same: "", add: "added: ", remove: "removed: " } as const;

/**
 * Says which version one side of the comparison is.
 * @param props - The component's props.
 * @param props.label - `From` or `To`.
 * @param props.path - The file's path.
 * @param props.commit - The commit of that side.
 * @returns The description, with a link to read that version.
 */
const Side = ({
  label,
  path,
  commit,
}: {
  label: string;
  path: string;
  commit: HistoryCommit;
}): ReactElement => (
  <div className="flex flex-col gap-0.5 rounded-xl border border-line bg-surface p-3 text-sm">
    <span className="text-xs font-medium tracking-wider text-muted uppercase">{label}</span>
    <Link
      prefetch={false}
      href={versionHref(path, commit.sha)}
      className="inline-block py-1 break-words text-accent hover:underline sm:py-0"
    >
      {commit.message || commit.sha.slice(0, 7)}
    </Link>
    <span className="text-xs text-muted">
      {[formatWhen(commit.date), commit.author, commit.sha.slice(0, 7)].filter(Boolean).join(" · ")}
    </span>
  </div>
);

/**
 * The switch between the two layouts. Each choice is a link, so it works without a script and the
 * choice is part of the address.
 * @param props - The component's props.
 * @param props.path - The file's path.
 * @param props.from - The older commit.
 * @param props.to - The newer commit.
 * @param props.layout - The layout in use.
 * @returns The switch.
 */
const LayoutSwitch = ({
  path,
  from,
  to,
  layout,
}: {
  path: string;
  from: HistoryCommit;
  to: HistoryCommit;
  layout: DiffLayout;
}): ReactElement => (
  <nav aria-label="Layout" className="flex rounded-lg border border-line bg-surface p-0.5 text-sm">
    {(["unified", "split"] as const).map((choice) => (
      <Link
        key={choice}
        prefetch={false}
        href={`${compareHref(path, from.sha, to.sha)}&layout=${choice}`}
        aria-current={choice === layout ? "true" : undefined}
        className="rounded-md px-3 py-1.5 text-muted capitalize transition-colors hover:text-foreground aria-[current=true]:bg-accent-soft aria-[current=true]:font-medium aria-[current=true]:text-accent sm:py-1"
      >
        {choice}
      </Link>
    ))}
  </nav>
);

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
 * Renders the comparison.
 * @param props - The component's props.
 * @param props.title - What to call the file.
 * @param props.path - The file's path from the repository root.
 * @param props.from - The older commit.
 * @param props.to - The newer commit.
 * @param props.rows - The lines to show, or null when the versions are too large to compare.
 * @param props.added - How many lines were added.
 * @param props.removed - How many lines were removed.
 * @param props.layout - How to lay the lines out. Unified by default.
 * @returns The comparison.
 * @example
 * <DiffView title="A plan" path={path} from={a} to={b} rows={rows} added={2} removed={1} />
 */
export const DiffView = ({
  title,
  path,
  from,
  to,
  rows,
  added,
  removed,
  layout = "unified",
}: {
  title: string;
  path: string;
  from: HistoryCommit;
  to: HistoryCommit;
  rows: readonly DiffRow[] | null;
  added: number;
  removed: number;
  layout?: DiffLayout;
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <PageHeader title="Compare versions">
      <Link
        prefetch={false}
        href={historyHref(path)}
        className="font-medium text-accent hover:underline"
      >
        {title}
      </Link>
      <span className="mt-0.5 block text-xs break-all">{path}</span>
    </PageHeader>

    <div className="grid gap-4 sm:grid-cols-2">
      <Side label="From" path={path} commit={from} />
      <Side label="To" path={path} commit={to} />
    </div>

    {rows === null ? (
      <p role="status" className="text-muted">
        These versions are too large to compare here.
      </p>
    ) : added === 0 && removed === 0 ? (
      <p role="status" className="text-muted">
        The two versions are identical.
      </p>
    ) : (
      <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted" role="status">
            {added} {added === 1 ? "line" : "lines"} added, {removed}{" "}
            {removed === 1 ? "line" : "lines"} removed.
          </p>
          <LayoutSwitch path={path} from={from} to={to} layout={layout} />
        </div>
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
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
                      <tr
                        key={`${row.oldNo ?? "-"}:${row.newNo ?? "-"}`}
                        className={ROW_CLASS[row.type]}
                      >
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
      </>
    )}
  </div>
);
