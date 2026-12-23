/**
 * @file The classes and marks the comparison shares between its layouts: the background of a line
 * that was added or removed, and the mark that says so both to the eye and to a screen reader.
 */

/** The background of a line, by what happened to it. */
export const ROW_CLASS = {
  same: "",
  add: "bg-ok/10",
  remove: "bg-bad/10",
} as const;

/** The mark in front of a line, by what happened to it. */
export const MARKER = { same: " ", add: "+", remove: "-" } as const;

/** What a screen reader hears in front of a line, by what happened to it. */
export const MARKER_LABEL = { same: "", add: "added: ", remove: "removed: " } as const;

/** How the two versions are laid out: one column of lines, or the old version beside the new. */
export type DiffLayout = "unified" | "split";
