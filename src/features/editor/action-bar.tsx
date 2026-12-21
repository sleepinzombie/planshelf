/**
 * @file The editor's buttons, in a bar that sticks to the bottom of the window. The page is long and
 * a review opens far below the text, so the buttons have to stay where they can be reached. The bar
 * also says in a line what state the editor is in, so it is clear whether there is anything to
 * review or save.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { BUTTON, BUTTON_PRIMARY } from "@/components/ui/styles";
import { viewHref } from "@/lib/navigation/hrefs";

/** What the editor is doing, which decides the buttons and the line of text. */
export type BarState = "pending" | "reviewing" | "failed" | "unchanged" | "changed";

const NOTES: Record<BarState, string> = {
  pending: "Working...",
  reviewing: "Check the changes above, then save.",
  failed: "Not saved. See the message above.",
  unchanged: "No changes yet.",
  changed: "Unsaved changes. Review them before saving.",
};

/**
 * Renders the bar.
 * @param props - The component's props.
 * @param props.path - The entry's path, which Cancel goes back to.
 * @param props.state - What the editor is doing.
 * @param props.disabled - Whether the buttons that send the form are off.
 * @param props.onReview - Called when Review is pressed, to note what was reviewed.
 * @returns The bar.
 * @example
 * <ActionBar path={path} state="changed" disabled={false} onReview={noteDraft} />
 */
export const ActionBar = ({
  path,
  state,
  disabled,
  onReview,
}: {
  path: string;
  state: BarState;
  disabled: boolean;
  onReview: () => void;
}): ReactElement => (
  <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-background/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
    <button
      type="submit"
      name="intent"
      value="review"
      disabled={disabled}
      onClick={onReview}
      className={state === "reviewing" ? BUTTON : BUTTON_PRIMARY}
    >
      {state === "pending"
        ? "Working..."
        : state === "reviewing"
          ? "Review again"
          : "Review changes"}
    </button>
    {state === "reviewing" && (
      <button
        type="submit"
        name="intent"
        value="save"
        disabled={disabled}
        className={BUTTON_PRIMARY}
      >
        Save to the repository
      </button>
    )}
    <Link prefetch={false} href={viewHref(path)} className={BUTTON}>
      Cancel
    </Link>
    <p role="status" className="text-sm text-muted">
      {NOTES[state]}
    </p>
  </div>
);
