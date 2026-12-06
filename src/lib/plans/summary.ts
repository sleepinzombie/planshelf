/**
 * @file What the dashboard shows: how many entries each project has in each status, and the
 * things that need someone's attention.
 */

import type { Drift } from "./index-file";
import { DOC_ORDER, PLAN_ORDER, type Entry } from "./entries";
import { hasKnownStatus } from "./filters";

/** The statuses that get a column, plans first. */
export const STATUS_COLUMNS: readonly string[] = [...PLAN_ORDER, ...DOC_ORDER];

/** The entries of one project, counted. */
export type ProjectSummary = {
  /** The project's name. */
  project: string;
  /** How many entries have each known status. A status nobody has is missing, not zero. */
  counts: Record<string, number>;
  /** How many entries have a status their type cannot have, or none. */
  other: number;
  /** How many entries the project has. */
  total: number;
};

/**
 * Counts the entries of every project.
 * @param entries - Every entry.
 * @returns One summary per project, in alphabetical order.
 * @example
 * summarise(entries).map((project) => [project.project, project.total]);
 */
export const summarise = (entries: readonly Entry[]): ProjectSummary[] => {
  const projects = new Map<string, ProjectSummary>();
  for (const entry of entries) {
    const summary = projects.get(entry.project) ?? {
      project: entry.project,
      counts: {},
      other: 0,
      total: 0,
    };
    summary.total += 1;
    if (hasKnownStatus(entry)) {
      summary.counts[entry.status] = (summary.counts[entry.status] ?? 0) + 1;
    } else {
      summary.other += 1;
    }
    projects.set(entry.project, summary);
  }
  return [...projects.values()].sort((a, b) =>
    a.project < b.project ? -1 : a.project > b.project ? 1 : 0,
  );
};

/**
 * Lists what needs someone's attention: the index and the files disagreeing, and statuses no
 * one knows. The files are the source of truth, so every message is about the index or about a
 * file to fix, and nothing here is changed by the app.
 * @param input - What was read from the repository.
 * @param input.entries - Every entry.
 * @param input.drift - Where the index and the files disagree.
 * @param input.hasIndex - Whether the repository has an index file.
 * @returns One message per problem. Empty when everything is in order.
 * @example
 * attentionItems({ entries, drift: [], hasIndex: true }); // []
 */
export const attentionItems = (input: {
  entries: readonly Entry[];
  drift: readonly Drift[];
  hasIndex: boolean;
}): string[] => {
  const items: string[] = [];
  if (input.entries.length > 0 && !input.hasIndex) {
    items.push("The repository has no INDEX.md, so none of its entries has a row.");
  } else {
    items.push(...input.drift.map((problem) => problem.message));
  }
  for (const entry of input.entries) {
    if (!hasKnownStatus(entry)) {
      items.push(
        `${entry.path} has ${entry.status ? `the status '${entry.status}'` : "no status"}, which is not a status a ${entry.type} can have`,
      );
    }
  }
  return items;
};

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
 * {@link attentionItems} does, so the dashboard and the page never disagree.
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
      message: `${entry.path} has ${entry.status ? `the status '${entry.status}'` : "no status"}, which is not a status a ${entry.type} can have`,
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
