/**
 * @file What the dashboard counts: how many entries each project has in each status.
 */

import type { Entry } from "./entries";
import { DOC_ORDER, PLAN_ORDER, hasKnownStatus } from "./statuses";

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
