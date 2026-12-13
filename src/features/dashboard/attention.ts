/**
 * @file What needs someone's attention on the dashboard: the index and the files disagreeing, and
 * statuses no one knows.
 */

import type { Entry } from "@/lib/catalog/entries";
import type { Drift } from "@/lib/catalog/index-file";
import { hasKnownStatus, unknownStatusMessage } from "@/lib/catalog/statuses";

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
      items.push(unknownStatusMessage(entry));
    }
  }
  return items;
};
