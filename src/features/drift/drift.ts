/**
 * @file What the drift page shows: the places where the index and the files disagree, and the
 * files with a status nobody knows, grouped by kind.
 */

import type { Entry } from "@/lib/catalog/entries";
import type { Drift } from "@/lib/catalog/index-file";
import { hasKnownStatus, unknownStatusMessage } from "@/lib/catalog/statuses";

/** One problem on the drift page. */
export type DriftItem = {
  /** The file the problem is about. */
  path: string;
  /** What is wrong, in a sentence. */
  message: string;
  /** Whether the file exists, so the page can link to it. A row for a missing file has none. */
  exists: boolean;
};

/** Problems of one kind. */
export type DriftGroup = {
  /** A stable name for the group. */
  kind: "missing-row" | "status-differs" | "missing-file" | "unknown-status";
  /** The heading. */
  title: string;
  /** How to put it right. */
  fix: string;
  /** The problems, in the order they were found. */
  items: DriftItem[];
};

/**
 * Groups what needs attention by kind, for the page that lists it. It reports exactly what
 * the dashboard's list of what needs attention does, so the dashboard and the page never disagree.
 * @param input - What was read from the repository.
 * @param input.entries - Every entry.
 * @param input.drift - Where the index and the files disagree.
 * @param input.hasIndex - Whether the repository has an index file.
 * @returns The note about a missing index, if there is one, and the groups that have problems.
 * @example
 * driftReport({ entries, drift, hasIndex: true }).groups.map((group) => group.title);
 */
export const driftReport = (input: {
  entries: readonly Entry[];
  drift: readonly Drift[];
  hasIndex: boolean;
}): { noIndex: boolean; groups: DriftGroup[] } => {
  const noIndex = input.entries.length > 0 && !input.hasIndex;
  const onDisk = new Set(input.entries.map((entry) => entry.path));
  /**
   * Turns the index problems of one kind into items.
   * @param kind - The kind of problem.
   * @returns The items, or none when there is no index to disagree with.
   */
  const fromDrift = (kind: Drift["kind"]): DriftItem[] =>
    noIndex
      ? []
      : input.drift
          .filter((problem) => problem.kind === kind)
          .map((problem) => ({
            path: problem.path,
            message: problem.message,
            exists: onDisk.has(problem.path),
          }));
  const unknown: DriftItem[] = input.entries
    .filter((entry) => !hasKnownStatus(entry))
    .map((entry) => ({
      path: entry.path,
      message: unknownStatusMessage(entry),
      exists: true,
    }));
  const groups: DriftGroup[] = [
    {
      kind: "missing-row",
      title: "Files with no row in the index",
      fix: "Add a row for each of these files to INDEX.md.",
      items: fromDrift("missing-row"),
    },
    {
      kind: "status-differs",
      title: "Files whose status differs from their row",
      fix: "The file's front matter is the source of truth, so change the badge on its row.",
      items: fromDrift("status-differs"),
    },
    {
      kind: "missing-file",
      title: "Rows for files that do not exist",
      fix: "Remove each of these rows from INDEX.md, or restore the file.",
      items: fromDrift("missing-file"),
    },
    {
      kind: "unknown-status",
      title: "Files with a status their type cannot have",
      fix: "Set a status that plans or docs can have in the file's front matter.",
      items: unknown,
    },
  ];
  return { noIndex, groups: groups.filter((group) => group.items.length > 0) };
};
