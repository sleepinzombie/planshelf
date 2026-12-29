/**
 * @file Loads what the tabs of a document need on the pages that are not about its current text, such
 * as its history. The document was read to build the catalog and is kept in memory, so this asks
 * GitHub for nothing more than those pages already do.
 */

import "server-only";

import { getRepoConfig } from "@/lib/github/config";
import { datedLogOf } from "@/lib/markdown/dated-log";
import { githubFileUrl } from "@/lib/navigation/hrefs";

import { loadDocument } from "./load-document";

/** What the tabs need to know about a document. */
export type TabsInfo = { path: string; githubUrl: string; log: boolean; editable: boolean };

/**
 * Loads it for a document.
 * @param path - A path that has already passed `parseHistoryPath`.
 * @returns What the tabs need, or null when the document could not be read, and then the page shows
 * no tabs.
 * @example
 * const tabs = await loadTabs(path);
 */
export const loadTabs = async (path: string): Promise<TabsInfo | null> => {
  const result = await loadDocument(path);
  return result.status !== "ok"
    ? null
    : {
        path,
        githubUrl: githubFileUrl(getRepoConfig(), result.sha, path),
        log: result.entry !== null && datedLogOf(result.text) !== null,
        editable: result.entry !== null,
      };
};
