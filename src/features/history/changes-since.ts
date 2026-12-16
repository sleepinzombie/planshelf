/**
 * @file Chooses the earlier version a document is compared with on the page that lists what
 * changed. The reader can name a version, or a date, or name nothing and get the version before
 * the latest one. A named version must be one of the file's own commits, so no other commit is
 * ever read.
 */

import type { HistoryCommit } from "@/lib/github/reader/types";

/** The earlier version to compare with. */
export type SinceChoice =
  | {
      status: "ok";
      /** The version to compare with, or null when the file has no earlier version. */
      since: HistoryCommit | null;
      /** Whether the date asked for is earlier than the file's first version, so its first version was used. */
      beforeFirst: boolean;
    }
  | { status: "not-found" };

/**
 * Chooses the earlier version.
 * @param commits - Every commit that changed the file, newest first.
 * @param ask - What the reader asked for.
 * @param ask.since - The SHA of a commit, which takes precedence over a date.
 * @param ask.date - A day, as `YYYY-MM-DD`. The version used is the newest one made on or before
 * that day, in UTC, which is the version the reader would have seen then.
 * @returns The version, or `not-found` when the SHA is not one of the file's commits.
 * @example
 * chooseSince(commits, { since: null, date: null }); // the version before the latest one
 */
export const chooseSince = (
  commits: readonly HistoryCommit[],
  ask: { since: string | null; date: string | null },
): SinceChoice => {
  if (ask.since !== null) {
    const found = commits.find((commit) => commit.sha === ask.since);
    return found ? { status: "ok", since: found, beforeFirst: false } : { status: "not-found" };
  }
  if (ask.date !== null) {
    const day = ask.date;
    const onOrBefore = commits.find(
      (commit) => commit.date !== "" && commit.date.slice(0, 10) <= day,
    );
    const oldest = commits[commits.length - 1] ?? null;
    return onOrBefore
      ? { status: "ok", since: onOrBefore, beforeFirst: false }
      : { status: "ok", since: oldest, beforeFirst: oldest !== null };
  }
  return { status: "ok", since: commits[1] ?? null, beforeFirst: false };
};
