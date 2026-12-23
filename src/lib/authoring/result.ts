/**
 * @file What preparing a save gives back: the files to commit, or the reasons there is nothing to
 * commit.
 */

import type { Problem } from "./fields";
import type { Finding } from "./scan";

/** One file to write in the commit. */
export type FileChange = {
  /** The path from the repository root. */
  path: string;
  /** The whole new content. */
  text: string;
};

/** A save that can go ahead. */
export type Ready = {
  ok: true;
  /** The path of the entry that was edited or created. */
  path: string;
  /** Every file the commit holds: the entry, the index, and an entry that was replaced. */
  files: FileChange[];
  /** Things worth a look that do not stop the save. */
  warnings: Finding[];
};

/** A save that is refused. */
export type Refused = {
  ok: false;
  /**
   * Why: a value is not allowed, nothing would change, or the text looks like it holds a secret.
   */
  reason: "invalid" | "nothing-to-save" | "secret";
  /** The values that are not allowed. */
  problems: Problem[];
  /** The credentials that were found, masked. */
  findings: Finding[];
};

/** The outcome of preparing a save. */
export type Prepared = Ready | Refused;

/**
 * Builds a refusal because of values that are not allowed.
 * @param problems - What is wrong.
 * @returns The refusal.
 * @example
 * invalid([{ field: "status", message: "status must be one of draft, active" }]);
 */
export const invalid = (problems: Problem[]): Refused => ({
  ok: false,
  reason: "invalid",
  problems,
  findings: [],
});

/**
 * Builds a refusal because nothing would change.
 * @returns The refusal.
 */
export const nothingToSave = (): Refused => ({
  ok: false,
  reason: "nothing-to-save",
  problems: [{ field: "", message: "There is nothing to save." }],
  findings: [],
});

/**
 * Builds a refusal because the text holds what looks like a secret.
 * @param findings - What was found, masked.
 * @returns The refusal.
 */
export const secretFound = (findings: Finding[]): Refused => ({
  ok: false,
  reason: "secret",
  problems: [{ field: "", message: "The text looks like it holds a secret." }],
  findings,
});
