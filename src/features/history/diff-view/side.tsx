/**
 * @file Says which version one side of a comparison is.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { formatWhen } from "@/lib/format/date";
import type { HistoryCommit } from "@/lib/github/reader/types";
import { versionHref } from "@/lib/navigation/hrefs";

/**
 * Says which version one side of the comparison is.
 * @param props - The component's props.
 * @param props.label - `From` or `To`.
 * @param props.path - The file's path.
 * @param props.commit - The commit of that side.
 * @returns The description, with a link to read that version.
 * @example
 * <Side label="From" path={path} commit={commit} />
 */
export const Side = ({
  label,
  path,
  commit,
}: {
  label: string;
  path: string;
  commit: HistoryCommit;
}): ReactElement => (
  <div className="flex flex-col gap-0.5 rounded-2xl border border-line bg-card px-5 py-3.5 text-sm shadow-card">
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
