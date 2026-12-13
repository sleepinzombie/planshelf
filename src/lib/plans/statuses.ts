/**
 * @file The statuses a plan or a doc can have, in the order they are shown, which of them are
 * worth reading by default, and whether an entry's status is one its type can have.
 */

import type { Entry } from "./entries";

/** The statuses a plan can have, in the order they are shown. */
export const PLAN_ORDER = ["active", "draft", "done", "abandoned"] as const;
/** The statuses a doc can have, in the order they are shown. */
export const DOC_ORDER = ["current", "outdated", "archived"] as const;

/** The statuses worth reading, which pages show unless asked for everything. */
export const SHOWN_BY_DEFAULT: ReadonlySet<string> = new Set([
  "active",
  "draft",
  "current",
  "outdated",
]);

/**
 * Says what is wrong with an entry whose status its type cannot have, for the lists of what needs
 * attention.
 * @param entry - An entry whose status is not a known one for its type.
 * @returns The message, which names the file and what its status is.
 * @example
 * unknownStatusMessage(entry); // "plans/p/a.md has the status 'current', which is not a status a plan can have"
 */
export const unknownStatusMessage = (entry: Entry): string =>
  `${entry.path} has ${entry.status ? `the status '${entry.status}'` : "no status"}, which is not a status a ${entry.type} can have`;

/**
 * Whether an entry's status is one its type can have. A plan that says `current`, or an entry
 * with no status at all, is not.
 * @param entry - An entry.
 * @returns Whether its status is a known one for its type.
 */
export const hasKnownStatus = (entry: Entry): boolean =>
  (entry.type === "plan"
    ? (PLAN_ORDER as readonly string[])
    : (DOC_ORDER as readonly string[])
  ).includes(entry.status);
