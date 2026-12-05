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
