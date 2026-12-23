/**
 * @file The subject of the commit that adds a new plan or doc, in the form `Add <project> plan: <title>`
 * and cut at 72 characters, so every such commit in a history reads the same.
 */

import type { EntryType } from "@/lib/catalog/entries";

/** The longest subject, which keeps a one-line log readable. */
const MAX_LENGTH = 72;

/**
 * Builds the default commit subject for a new entry, cut at a word boundary when it is too long.
 * @param type - Plan or doc.
 * @param project - The entry's project.
 * @param title - The entry's title.
 * @returns The subject, such as `Add alpha plan: A new plan`.
 * @example
 * createSubject("plan", "alpha", "A new plan"); // "Add alpha plan: A new plan"
 */
export const createSubject = (type: EntryType, project: string, title: string): string => {
  const subject = `Add ${project} ${type}: ${title.trim()}`;
  if (subject.length <= MAX_LENGTH) {
    return subject;
  }
  const cut = subject.slice(0, MAX_LENGTH);
  return (cut.includes(" ") ? cut.slice(0, cut.lastIndexOf(" ")) : cut).replace(/[:,;]+$/, "");
};
