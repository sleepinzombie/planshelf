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

import { CARD } from "./card-styles";
import { BUTTON_PRIMARY } from "./form-styles";
import { PageHeader } from "./page-header";
import { SelectField } from "./select-field";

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
    <PageHeader title="History">
      <Link prefetch={false} href={currentHref} className="font-medium text-accent hover:underline">
        {title}
      </Link>
      <span className="mt-0.5 block text-xs break-all">{path}</span>
    </PageHeader>

    {commits.length === 0 ? (
      <p>No commits were found for this file.</p>
    ) : (
      <>
        <p className="text-sm text-muted" role="status">
          {commits.length} {commits.length === 1 ? "version" : "versions"}
          {commits.length >= LISTED_AT_MOST &&
            `, the latest ${LISTED_AT_MOST} (older ones are not listed)`}
          .
        </p>

        {commits.length > 1 && (
          <form
            method="get"
            action={compareAction(path)}
            className={`${CARD} flex flex-wrap items-end gap-4`}
          >
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-muted">From (older)</span>
              <SelectField name="from" defaultValue={commits[1]?.sha} className="max-w-md">
                {commits.map((commit) => (
                  <CommitOption key={commit.sha} commit={commit} />
                ))}
              </SelectField>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-muted">To (newer)</span>
              <SelectField name="to" defaultValue={commits[0]?.sha} className="max-w-md">
                {commits.map((commit) => (
                  <CommitOption key={commit.sha} commit={commit} />
                ))}
              </SelectField>
            </label>
            <button type="submit" className={BUTTON_PRIMARY}>
              Compare
            </button>
          </form>
        )}

        <ol className="flex flex-col">
          {commits.map((commit, index) => {
            const previous = commits[index + 1];
            return (
              <li key={commit.sha} className="relative flex gap-4 pb-6 last:pb-0">
                {index < commits.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-4 bottom-0 left-[5px] w-px bg-line"
                  />
                )}
                <span
                  aria-hidden="true"
                  className={`relative mt-1.5 size-3 shrink-0 rounded-full border-2 ${
                    index === 0 ? "border-accent bg-accent" : "border-line bg-background"
                  }`}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="font-medium break-words">
                    {commit.message || commit.sha.slice(0, 7)}
                    {index === 0 && (
                      <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 align-middle text-xs font-medium text-accent">
                        current
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted">
                    {[formatWhen(commit.date), commit.author, commit.sha.slice(0, 7)]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                  <div className="flex flex-wrap gap-x-4 text-sm">
                    <Link
                      prefetch={false}
                      href={versionHref(path, commit.sha)}
                      className="inline-block py-1.5 text-accent hover:underline sm:py-0"
                    >
                      View this version
                    </Link>
                    {previous && (
                      <Link
                        prefetch={false}
                        href={compareHref(path, previous.sha, commit.sha)}
                        className="inline-block py-1.5 text-accent hover:underline sm:py-0"
                      >
                        Compare with the version before
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </>
    )}
  </div>
);
