/**
 * @file The note above an earlier version of a file, which says it is not the current one and
 * leads back to the current version, the history and the comparison with it.
 */

import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/reader/types";
import { formatWhen } from "@/lib/format/date";
import { compareHref, historyHref } from "@/lib/navigation/hrefs";

import { TextLink } from "@/components/ui/text-link";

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
      className="flex flex-col gap-1 rounded-2xl border border-warn/40 bg-warn/10 px-5 py-3 text-sm"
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
            <TextLink href={currentHref} strong>
              Current version
            </TextLink>
            <TextLink href={compareHref(path, commit.sha, current.sha)} strong>
              Compare with the current version
            </TextLink>
          </>
        )}
        <TextLink href={historyHref(path)} strong>
          History
        </TextLink>
      </p>
    </aside>
  );
};
