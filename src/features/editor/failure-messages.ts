/**
 * @file What the editor says when a save or a review does not go ahead, for each reason. Every
 * message is fixed text. The values the user typed are never repeated in it, and what the user
 * typed is kept in the page whatever the reason.
 */

import type { FailureReason } from "./edit-state";

/** A heading and an explanation. */
export type FailureMessage = {
  /** What happened, in a few words. */
  title: string;
  /** What it means and what to do. */
  detail: string;
};

/** The message for each reason. */
export const FAILURE_MESSAGES: Record<FailureReason, FailureMessage> = {
  invalid: {
    title: "Some values are not allowed",
    detail: "Fix what is listed below, then review again. Nothing was saved.",
  },
  "nothing-to-save": {
    title: "There is nothing to save",
    detail: "The text is the same as what is saved, apart from line endings and the final newline.",
  },
  secret: {
    title: "The text looks like it holds a secret",
    detail:
      "Remove it from the text, then review again. Nothing was saved, and there is no way to save past this check.",
  },
  conflict: {
    title: "The repository changed while you were editing",
    detail:
      "Someone or something saved to it after this page loaded, so nothing was written. Your text is still here. Open the latest version in a new tab to see what changed, copy anything you need, then reload.",
  },
  unauthorized: {
    title: "You have to sign in again",
    detail:
      "GitHub did not accept the sign-in. Your text is still here. Sign in again in a new tab, then come back to this page and save.",
  },
  forbidden: {
    title: "The app is not allowed to save here",
    detail:
      "The GitHub App has no permission to write to the repository. Your text is still here. The owner has to allow Contents read and write on the installation.",
  },
  "not-found": {
    title: "The file or the index is not there",
    detail: "The repository no longer has this file or its index. Your text is still here.",
  },
  "rate-limited": {
    title: "GitHub is limiting requests",
    detail: "Wait a little, then try again. Your text is still here.",
  },
  unavailable: {
    title: "GitHub could not be reached",
    detail: "Try again in a moment. Your text is still here.",
  },
  "not-set-up": {
    title: "Saving is switched off",
    detail:
      "The deployment has no commit author or time zone set. Your text is still here, but it cannot be saved until the owner sets them.",
  },
};
