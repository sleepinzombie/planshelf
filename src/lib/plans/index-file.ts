/**
 * @file Reads the index file, which lists every entry with a status badge, and finds where it
 * no longer agrees with the files. The files' own front matter is the source of truth, so a
 * difference is a problem in the index, and it is reported rather than corrected.
 */

import type { Entry } from "./entries";

/** The path of the index file from the repository root. */
export const INDEX_PATH = "INDEX.md";

/** One way the index and the files disagree. */
export type Drift =
  | {
      /** A file has no row in the index. */
      kind: "missing-row";
      path: string;
      message: string;
    }
  | {
      /** A file's status is not the one on its row. */
      kind: "status-differs";
      path: string;
      message: string;
    }
  | {
      /** A row links a file that does not exist. */
      kind: "missing-file";
      path: string;
      message: string;
    };

const LINK = /\]\(((?:plans|docs)\/[^)]+\.md)\)/;
const BADGE = /!\[([a-z]+)\]/;
const LINE_BREAK = /\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/;

/**
 * Maps each entry the index links to the status in that row's badge.
 *
 * Only table rows count. Lines inside a code fence are skipped, because an index may show an
 * example table there. A row with a link but no badge maps to an empty status. When a path
 * appears twice, the later row wins.
 * @param text - The index file's content.
 * @returns The path of each linked entry and the status of its row.
 * @example
 * parseIndexRows("| ![active](badge.svg) | 2026-01-01 | [Plan](plans/example/a.md) |");
 * // Map { "plans/example/a.md" => "active" }
 */
export const parseIndexRows = (text: string): Map<string, string> => {
  const rows = new Map<string, string>();
  let inCode = false;
  for (const line of text.split(LINE_BREAK)) {
    if (line.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode || !line.startsWith("|")) {
      continue;
    }
    const link = LINK.exec(line)?.[1];
    if (link) {
      rows.set(link, BADGE.exec(line)?.[1] ?? "");
    }
  }
  return rows;
};

/**
 * Finds the differences between the files and the index: a file with no row, a status that
 * differs between a file and its row, and a row that links a file that does not exist.
 * @param entries - The entries that were read from the files.
 * @param rows - The index rows, from {@link parseIndexRows}.
 * @param project - Limits the check to one project. Without it, every project is checked.
 * @returns The problems, files first and then rows, each in the order they were found.
 * @example
 * findDrift(entries, parseIndexRows(indexText)); // [] when they agree
 */
export const findDrift = (
  entries: readonly Entry[],
  rows: ReadonlyMap<string, string>,
  project?: string,
): Drift[] => {
  const problems: Drift[] = [];
  const scoped = project === undefined ? entries : entries.filter((e) => e.project === project);
  const onDisk = new Set(scoped.map((entry) => entry.path));
  for (const entry of scoped) {
    const row = rows.get(entry.path);
    if (row === undefined) {
      problems.push({
        kind: "missing-row",
        path: entry.path,
        message: `${entry.path} has no row in ${INDEX_PATH}`,
      });
    } else if (row !== entry.status) {
      problems.push({
        kind: "status-differs",
        path: entry.path,
        message: `${entry.path} is '${entry.status}' in its file but '${row}' in ${INDEX_PATH}`,
      });
    }
  }
  for (const path of rows.keys()) {
    const inScope = project === undefined || path.split("/")[1] === project;
    if (inScope && !onDisk.has(path)) {
      problems.push({
        kind: "missing-file",
        path,
        message: `${INDEX_PATH} links ${path}, which does not exist`,
      });
    }
  }
  return problems;
};
