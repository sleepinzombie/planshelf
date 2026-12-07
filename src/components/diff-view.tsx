/**
 * @file The comparison of two versions of a file: the lines that were added and removed, with a
 * few unchanged lines around each change. Every line is shown as text, never as markup.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/client";
import type { DiffRow } from "@/lib/plans/diff";
import { formatWhen } from "@/lib/plans/format-date";
import { historyHref, versionHref } from "@/lib/plans/routes";

const ROW_CLASS = {
  same: "",
  add: "bg-green-100 dark:bg-green-950/60",
  remove: "bg-red-100 dark:bg-red-950/60",
} as const;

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
  <div className="flex flex-col gap-0.5 text-sm">
    <span className="font-medium">{label}</span>
    <Link
      prefetch={false}
      href={versionHref(path, commit.sha)}
      className="inline-block py-1 break-words underline underline-offset-2 sm:py-0"
    >
      {commit.message || commit.sha.slice(0, 7)}
    </Link>
    <span className="text-xs text-zinc-500">
      {[formatWhen(commit.date), commit.author, commit.sha.slice(0, 7)].filter(Boolean).join(" · ")}
    </span>
  </div>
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
}: {
  title: string;
  path: string;
  from: HistoryCommit;
  to: HistoryCommit;
  rows: readonly DiffRow[] | null;
  added: number;
  removed: number;
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight">Compare versions</h1>
      <p>
        <Link
          prefetch={false}
          href={historyHref(path)}
          className="inline-block py-1.5 font-medium underline-offset-2 hover:underline sm:py-0"
        >
          {title}
        </Link>
      </p>
      <p className="text-xs break-all text-zinc-500">{path}</p>
    </header>

    <div className="grid gap-4 sm:grid-cols-2">
      <Side label="From" path={path} commit={from} />
      <Side label="To" path={path} commit={to} />
    </div>

    {rows === null ? (
      <p role="status">These versions are too large to compare here.</p>
    ) : added === 0 && removed === 0 ? (
      <p role="status">The two versions are identical.</p>
    ) : (
      <>
        <p className="text-sm text-zinc-600 dark:text-zinc-400" role="status">
          {added} {added === 1 ? "line" : "lines"} added, {removed}{" "}
          {removed === 1 ? "line" : "lines"} removed.
        </p>
        <div className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800">
          <table className="w-full border-collapse font-mono text-xs">
            <caption className="sr-only">Lines that differ between the two versions</caption>
            <tbody>
              {rows.map((row, index) =>
                row.type === "gap" ? (
                  <tr key={`gap-${index}`} className="bg-zinc-100 text-zinc-500 dark:bg-zinc-900">
                    <td colSpan={4} className="px-3 py-1">
                      {row.skipped} unchanged {row.skipped === 1 ? "line" : "lines"}
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={`${row.oldNo ?? "-"}:${row.newNo ?? "-"}`}
                    className={ROW_CLASS[row.type]}
                  >
                    <td className="w-10 px-2 text-right text-zinc-500 select-none">{row.oldNo}</td>
                    <td className="w-10 px-2 text-right text-zinc-500 select-none">{row.newNo}</td>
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
