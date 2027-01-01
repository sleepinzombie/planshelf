/**
 * @file A file's history: every commit that changed it, with a link to read that version and to
 * compare it with the one before, and a form to compare any two. The forms and links are ordinary
 * GET requests, so they work without any script and every comparison has an address of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { Entry } from "@/lib/catalog/entries";
import type { HistoryCommit } from "@/lib/github/reader/types";
import { formatWhen } from "@/lib/format/date";
import { compareAction, compareHref, versionHref } from "@/lib/navigation/hrefs";

import { DocumentHeader } from "@/components/document/document-header";
import { BUTTON_PRIMARY, CARD } from "@/components/ui/styles";
import { SelectField } from "@/components/ui/select-field";
import { TextLink } from "@/components/ui/text-link";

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
 * The form that compares any two versions, which is an ordinary GET request.
 * @param props - The component's props.
 * @param props.path - The file's path from the repository root.
 * @param props.commits - The commits that changed it, newest first. There are at least two.
 * @returns The form.
 */
const CompareForm = ({
  path,
  commits,
}: {
  path: string;
  commits: readonly HistoryCommit[];
}): ReactElement => (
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
);

/**
 * One commit on the timeline, with the links to read that version and to compare it with the one
 * before.
 * @param props - The component's props.
 * @param props.commits - The commits that changed the file, newest first.
 * @param props.index - Which of them to show.
 * @param props.path - The file's path from the repository root.
 * @returns The list item.
 */
const CommitItem = ({
  commits,
  index,
  path,
}: {
  commits: readonly HistoryCommit[];
  index: number;
  path: string;
}): ReactElement => {
  const commit = commits[index] as HistoryCommit;
  const previous = commits[index + 1];
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {index < commits.length - 1 && (
        <span aria-hidden="true" className="absolute top-4 bottom-0 left-[5px] w-px bg-line" />
      )}
      <span
        aria-hidden="true"
        className={`relative mt-1.5 size-3 shrink-0 rounded-full border-2 ${
          index === 0 ? "border-accent bg-accent" : "border-line bg-surface"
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
          <TextLink href={versionHref(path, commit.sha)}>View this version</TextLink>
          {previous && (
            <TextLink href={compareHref(path, previous.sha, commit.sha)}>
              Compare with the version before
            </TextLink>
          )}
        </div>
      </div>
    </li>
  );
};

/**
 * Renders a file's history.
 * @param props - The component's props.
 * @param props.title - What to call the file.
 * @param props.entry - The file's entry, for the header. Null or missing for the README.
 * @param props.path - The file's path from the repository root.
 * @param props.commits - The commits that changed it, newest first.
 * @param props.currentHref - Where the file's current version is.
 * @returns The history.
 * @example
 * <HistoryList title="A plan" path="plans/p/a.md" commits={commits} currentHref="/view/plans/p/a.md" />
 */
export const HistoryList = ({
  title,
  entry = null,
  path,
  commits,
  currentHref,
}: {
  title: string;
  entry?: Entry | null;
  path: string;
  commits: readonly HistoryCommit[];
  currentHref: string;
}): ReactElement => (
  <div className="flex flex-col gap-4">
    <DocumentHeader title={title} entry={entry}>
      <Link
        prefetch={false}
        href={currentHref}
        className="font-mono text-xs break-all text-muted hover:text-foreground hover:underline"
      >
        {path}
      </Link>
    </DocumentHeader>

    {commits.length === 0 ? (
      <p>No commits were found for this file.</p>
    ) : (
      <>
        {commits.length > 1 && <CompareForm path={path} commits={commits} />}

        <div className={`${CARD} flex flex-col gap-4 p-5`}>
          <p className="text-lg font-semibold tracking-tight" role="status">
            {commits.length} {commits.length === 1 ? "version" : "versions"}
            {commits.length >= LISTED_AT_MOST &&
              `, the latest ${LISTED_AT_MOST} (older ones are not listed)`}
          </p>
          <ol className="flex flex-col">
            {commits.map((commit, index) => (
              <CommitItem key={commit.sha} commits={commits} index={index} path={path} />
            ))}
          </ol>
        </div>
      </>
    )}
  </div>
);
