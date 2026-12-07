/**
 * @file The note above an earlier version of a file, which says it is not the current one and
 * leads back to the current version, the history and the comparison with it.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/client";
import { formatWhen } from "@/lib/plans/format-date";
import { compareHref, historyHref } from "@/lib/plans/routes";

/**
 * Renders the note.
 * @param props - The component's props.
 * @param props.path - The file's path from the repository root.
 * @param props.commit - The commit this version is from.
 * @param props.current - The commit of the newest version.
 * @param props.currentHref - Where the file's current version is.
 * @returns The note.
 * @example
 * <VersionBanner path={path} commit={commit} current={commits[0]} currentHref="/view/plans/p/a.md" />
 */
export const VersionBanner = ({
  path,
  commit,
  current,
  currentHref,
}: {
  path: string;
  commit: HistoryCommit;
  current: HistoryCommit;
  currentHref: string;
}): ReactElement => {
  const isCurrent = commit.sha === current.sha;
  return (
    <aside
      role="note"
      className="flex flex-col gap-1 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm dark:border-amber-700 dark:bg-amber-950/40"
    >
      <p className="font-medium">
        {isCurrent ? "This is the current version." : "This is an earlier version."}
      </p>
      <p className="break-words">
        {[formatWhen(commit.date), commit.author, commit.message].filter(Boolean).join(" · ")}
      </p>
      <p className="flex flex-wrap gap-x-4">
        {!isCurrent && (
          <>
            <Link
              prefetch={false}
              href={currentHref}
              className="inline-block py-1.5 underline underline-offset-2 sm:py-0"
            >
              Current version
            </Link>
            <Link
              prefetch={false}
              href={compareHref(path, commit.sha, current.sha)}
              className="inline-block py-1.5 underline underline-offset-2 sm:py-0"
            >
              Compare with the current version
            </Link>
          </>
        )}
        <Link
          prefetch={false}
          href={historyHref(path)}
          className="inline-block py-1.5 underline underline-offset-2 sm:py-0"
        >
          History
        </Link>
      </p>
    </aside>
  );
};
