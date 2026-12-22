/**
 * @file What the editor's form and the New page's form share: sending the form to its server action
 * from a submit handler, remembering which draft a review is of so an edit after it hides the review,
 * working out the line the bar shows, and bringing a review or a notice into view when it arrives.
 *
 * The form is sent from a submit handler instead of through the form's own `action`, because React
 * resets a form after its action runs, and a reset puts a drop-down back to the value it had when
 * the page loaded while the state still holds the user's choice, so the next post would send the
 * old one.
 */

"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type RefObject,
  type SubmitEvent,
} from "react";

import type { BarState } from "./action-bar";
import { IDLE, type EditState } from "./edit-state";

/** What the form needs from the session. */
export type EditSession = {
  /** What the last action came to. */
  state: EditState;
  /** Whether a request is under way. */
  pending: boolean;
  /** Whether the review on the screen is of the draft as it is now. */
  reviewing: boolean;
  /** What the bar says and which buttons it shows. */
  barState: BarState;
  /** The element the review or notice sits in, which is scrolled into view. */
  results: RefObject<HTMLDivElement | null>;
  /** Sends the form to the action, with the button that was pressed. */
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  /** Notes that the draft as it is now is being reviewed. */
  noteReview: () => void;
};

/**
 * Runs the session of a form.
 * @param action - The server action the form posts to.
 * @param draft - Everything the user can change, as one string, so a change can be told from none.
 * @returns The state and handlers.
 * @example
 * const session = useEditSession(editEntry, JSON.stringify([values, text]));
 */
export const useEditSession = (
  action: (previous: EditState, form: FormData) => Promise<EditState>,
  draft: string,
): EditSession => {
  const [state, run] = useActionState<EditState, FormData>(action, IDLE);
  const [pending, startTransition] = useTransition();
  const [reviewedDraft, setReviewedDraft] = useState<string | null>(null);
  const [original] = useState(draft);
  const results = useRef<HTMLDivElement>(null);
  const reviewing = state.status === "review" && reviewedDraft === draft;
  const barState: BarState = pending
    ? "pending"
    : reviewing
      ? "reviewing"
      : state.status === "failed"
        ? "failed"
        : draft === original
          ? "unchanged"
          : "changed";

  // A review or a notice appears above the bar, possibly far from where the user is typing, so it is
  // brought into view when it arrives.
  useEffect(() => {
    if (state.status !== "idle") {
      results.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }, [state]);

  /**
   * Sends the form to the action, with the button that was pressed, which says whether to review or
   * to save.
   * @param event - The form's submit event.
   */
  const onSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const data = new FormData(event.currentTarget, event.nativeEvent.submitter);
    startTransition(() => run(data));
  };

  /**
   * Notes that the draft as it is now is the one being reviewed.
   * @returns Nothing.
   */
  const noteReview = (): void => setReviewedDraft(draft);

  return {
    state,
    pending,
    reviewing,
    barState,
    results,
    onSubmit,
    noteReview,
  };
};
