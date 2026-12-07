/**
 * @file A file's history: every commit that changed it, with a link to read that version and to
 * compare it with the one before, and a form to compare any two. The forms and links are ordinary
 * GET requests, so they work without any script and every comparison has an address of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/client";
import { formatWhen } from "@/lib/plans/format-date";
import { compareAction, compareHref, versionHref } from "@/lib/plans/routes";

const SELECT =
  "w-full max-w-md rounded-md border border-zinc-300 bg-transparent px-2 py-2 text-base sm:py-1 sm:text-sm dark:border-zinc-700";

/** The most commits the reader lists for a file. Reaching it means older ones are left out. */
const LISTED_AT_MOST = 100;

/**
 * One choice in a drop-down of commits.
 * @param props - The component's props.
 * @param props.commit - The commit.
 * @returns The option.
 */
const CommitOption = ({ commit }: { commit: HistoryCommit }): ReactElement => (
  <option value={commit.sha}>
    {[formatWhen(commit.date), commit.message || commit.sha.slice(0, 7)].filter(Boolean).join(" ")}
  </option>
);

/**
 * Renders a file's history.
 * @param props - The component's props.
 * @param props.title - What to call the file.
 * @param props.path - The file's path from the repository root.
 * @param props.commits - The commits that changed it, newest first.
 * @param props.currentHref - Where the file's current version is.
 * @returns The history.
 * @example
 * <HistoryList title="A plan" path="plans/p/a.md" commits={commits} currentHref="/view/plans/p/a.md" />
 */
export const HistoryList = ({
  title,
  path,
  commits,
  currentHref,
}: {
  title: string;
  path: string;
  commits: readonly HistoryCommit[];
  currentHref: string;
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight">History</h1>
      <p>
        <Link
          prefetch={false}
          href={currentHref}
          className="inline-block py-1.5 font-medium underline-offset-2 hover:underline sm:py-0"
        >
          {title}
        </Link>
      </p>
      <p className="text-xs break-all text-zinc-500">{path}</p>
    </header>

    {commits.length === 0 ? (
      <p>No commits were found for this file.</p>
    ) : (
      <>
        <p className="text-sm text-zinc-600 dark:text-zinc-400" role="status">
          {commits.length} {commits.length === 1 ? "version" : "versions"}
          {commits.length >= LISTED_AT_MOST &&
            `, the latest ${LISTED_AT_MOST} (older ones are not listed)`}
          .
        </p>

        {commits.length > 1 && (
          <form
            method="get"
            action={compareAction(path)}
            className="flex flex-wrap items-end gap-4"
          >
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">From (older)</span>
              <select name="from" defaultValue={commits[1]?.sha} className={SELECT}>
                {commits.map((commit) => (
                  <CommitOption key={commit.sha} commit={commit} />
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">To (newer)</span>
              <select name="to" defaultValue={commits[0]?.sha} className={SELECT}>
                {commits.map((commit) => (
                  <CommitOption key={commit.sha} commit={commit} />
                ))}
              </select>
            </label>
            <button type="submit" className="rounded-md border px-4 py-2 text-sm sm:py-1.5">
              Compare
            </button>
          </form>
        )}

        <ol className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-800">
          {commits.map((commit, index) => {
            const previous = commits[index + 1];
            return (
              <li key={commit.sha} className="flex flex-col gap-1 py-3">
                <div className="font-medium break-words">
                  {commit.message || commit.sha.slice(0, 7)}
                </div>
                <div className="text-xs text-zinc-500">
                  {[formatWhen(commit.date), commit.author, commit.sha.slice(0, 7)]
                    .filter(Boolean)
                    .join(" · ")}
                  {index === 0 && " · current"}
                </div>
                <div className="flex flex-wrap gap-x-4 text-sm">
                  <Link
                    prefetch={false}
                    href={versionHref(path, commit.sha)}
                    className="inline-block py-1.5 underline underline-offset-2 sm:py-0"
                  >
                    View this version
                  </Link>
                  {previous && (
                    <Link
                      prefetch={false}
                      href={compareHref(path, previous.sha, commit.sha)}
                      className="inline-block py-1.5 underline underline-offset-2 sm:py-0"
                    >
                      Compare with the version before
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </>
    )}
  </div>
);
