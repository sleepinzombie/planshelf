/**
 * @file What the editor's server actions hand back to the page. It holds only text and numbers, so
 * it can cross from the server to the browser, and nothing in it is a token or a path the user did not
 * already have.
 */

import type { DiffRow } from "@/lib/diff/diff";

/** Why a save or a review did not go ahead, in terms the page can explain. */
export type FailureReason =
  /** A value is not allowed. The problems say which. */
  | "invalid"
  /** The text is the same as what is saved. */
  | "nothing-to-save"
  /** The text looks like it holds a secret. The findings say where. */
  | "secret"
  /** The repository changed since the editor loaded it, so nothing was written. */
  | "conflict"
  /** GitHub did not accept the token, so the user has to sign in again. */
  | "unauthorized"
  /** The token may not write to the repository: the app's permission is missing. */
  | "forbidden"
  /** The repository, the file or the index is not there. */
  | "not-found"
  /** GitHub's rate limit is used up. */
  | "rate-limited"
  /** GitHub could not be reached or answered something unusable. */
  | "unavailable"
  /** The author or the time zone is not set, so saving is switched off. */
  | "not-set-up";

/** The changes to one file, as the review shows them. */
export type ReviewDiff = {
  /** The file's path. */
  path: string;
  /** The lines that changed, with a few unchanged ones around each change. */
  rows: DiffRow[];
  /** How many lines were added. */
  added: number;
  /** How many lines were removed. */
  removed: number;
  /** Whether the file is too large to compare, so no lines are shown. */
  tooLarge: boolean;
};

/** What the last action came to. */
export type EditState =
  | { status: "idle" }
  | {
      status: "review";
      /** The changes the commit would make, the entry first and the index after it. */
      diffs: ReviewDiff[];
      /** Things worth a look that do not stop the save, such as `line 4: email address a***@b.test`. */
      warnings: string[];
      /** The commit message that is used when the user does not write one. */
      defaultMessage: string;
    }
  | {
      status: "failed";
      reason: FailureReason;
      /** What is wrong with the values, in words. */
      problems: string[];
      /** What a scan found, masked, such as `line 4: GitHub token: ghp_...(40 chars)`. */
      findings: string[];
    };

/** The state before anything has been done. */
export const IDLE: EditState = { status: "idle" };
