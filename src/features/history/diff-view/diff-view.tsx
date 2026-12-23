/**
 * @file The comparison of two versions of a file: the lines that were added and removed, with a
 * few unchanged lines around each change. Every line is shown as text, never as markup.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/reader/types";
import { historyHref } from "@/lib/navigation/hrefs";
import { PageHeader } from "@/components/ui/page-header";

import type { DiffRow } from "@/lib/diff/diff";
import { DiffTable } from "@/components/diff/diff-table";
import type { DiffLayout } from "@/components/diff/diff-styles";
import { LayoutSwitch } from "./layout-switch";
import { Side } from "./side";

export type { DiffLayout } from "@/components/diff/diff-styles";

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
        <DiffTable rows={rows} layout={layout} />
      </>
    )}
  </div>
);
