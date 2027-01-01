/**
 * @file The page that lists what changed in a file since an earlier version, section by section,
 * so a long plan that keeps changing can be caught up on without rereading it. Everything that
 * comes from a file is shown as text, never as markup.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { Entry } from "@/lib/catalog/entries";
import type { HistoryCommit } from "@/lib/github/reader/types";
import { compareHref, historyHref, viewHref } from "@/lib/navigation/hrefs";

import { DocumentHeader } from "@/components/document/document-header";
import { Side } from "@/features/history/diff-view/side";
import type { SectionComparison } from "@/features/history/section-changes";

import { SectionList } from "./section-list";
import { SinceForms } from "./since-forms";

/**
 * Says how many sections changed, and how.
 * @param changes - The changed sections.
 * @returns A sentence such as "3 sections changed: 1 added, 2 edited."
 */
const describe = (changes: SectionComparison["changes"]): string => {
  const counts = (["added", "edited", "renamed", "removed"] as const)
    .map((status) => [status, changes.filter((change) => change.status === status).length] as const)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => `${count} ${status}`);
  return `${changes.length} ${changes.length === 1 ? "section" : "sections"} changed: ${counts.join(", ")}.`;
};

/**
 * Renders the page.
 * @param props - The component's props.
 * @param props.title - What to call the file.
 * @param props.entry - The file's entry, for the header. Null or missing for the README.
 * @param props.path - The file's path from the repository root.
 * @param props.commits - The commits that changed the file, newest first.
 * @param props.latest - The latest version.
 * @param props.since - The version the changes are counted from, or null when there is none.
 * @param props.beforeFirst - Whether the date asked for is before the file's first version.
 * @param props.date - The date that was asked for, or null.
 * @param props.comparison - What changed, or null when there is no earlier version.
 * @returns The page's content.
 * @example
 * <ChangesView title="A plan" path={path} commits={commits} latest={commits[0]} since={commits[1]} beforeFirst={false} date={null} comparison={comparison} />
 */
export const ChangesView = ({
  title,
  entry = null,
  path,
  commits,
  latest,
  since,
  beforeFirst,
  date,
  comparison,
}: {
  title: string;
  entry?: Entry | null;
  path: string;
  commits: readonly HistoryCommit[];
  latest: HistoryCommit;
  since: HistoryCommit | null;
  beforeFirst: boolean;
  date: string | null;
  comparison: SectionComparison | null;
}): ReactElement => (
  <div className="flex flex-col gap-4">
    <DocumentHeader title={title} entry={entry}>
      <Link
        prefetch={false}
        href={viewHref(path)}
        className="font-mono text-xs break-all text-muted hover:text-foreground hover:underline"
      >
        {path}
      </Link>
    </DocumentHeader>

    <SinceForms path={path} commits={commits} since={since} date={date} />

    {beforeFirst && (
      <p role="status" className="text-sm text-muted">
        The file had no version on or before {date}, so its first version is used.
      </p>
    )}

    {since === null || comparison === null ? (
      <p role="status" className="text-muted">
        This file has only one version, so there is nothing to compare it with.{" "}
        <Link prefetch={false} href={historyHref(path)} className="text-accent hover:underline">
          See its history
        </Link>
        .
      </p>
    ) : (
      <>
        <div className="grid gap-4 sm:grid-cols-2">
          <Side label="Since" path={path} commit={since} />
          <Side label="Now" path={path} commit={latest} />
        </div>
        {comparison.tooLarge ? (
          <p role="status" className="text-muted">
            These versions are too large to compare here.
          </p>
        ) : comparison.changes.length === 0 ? (
          <p role="status" className="text-muted">
            Nothing has changed since this version.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted" role="status">
              {describe(comparison.changes)}{" "}
              <Link
                prefetch={false}
                href={compareHref(path, since.sha, latest.sha)}
                className="text-accent hover:underline"
              >
                See every line
              </Link>
              .
            </p>
            <SectionList changes={comparison.changes} path={path} />
          </>
        )}
      </>
    )}
  </div>
);
