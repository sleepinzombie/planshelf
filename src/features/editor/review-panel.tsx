/**
 * @file The review before a save: what would change in each file the commit holds, anything the scan
 * found that is worth a look, and the commit message. The button that saves is in the editor's bar, which stays in view. The text and the rows
 * come from the server, which worked them out from what GitHub holds, and are shown as text.
 */

"use client";

import type { ReactElement } from "react";

import { DiffTable } from "@/components/diff/diff-table";
import { CARD, FIELD } from "@/components/ui/styles";

import type { EditState, ReviewDiff } from "./edit-state";

/**
 * Renders the changes to one file.
 * @param props - The component's props.
 * @param props.diff - The changes.
 * @returns The heading and the lines.
 */
const FileChanges = ({ diff }: { diff: ReviewDiff }): ReactElement => (
  <section className="flex flex-col gap-2">
    <h3 className="text-sm font-medium">
      <code>{diff.path}</code>
      <span className="ml-2 text-xs font-normal text-muted">
        +{diff.added} −{diff.removed}
      </span>
    </h3>
    {diff.tooLarge ? (
      <p className="text-sm text-muted">This file is too large to show the changes line by line.</p>
    ) : (
      <DiffTable rows={diff.rows} layout="unified" />
    )}
  </section>
);

/**
 * Renders the review.
 * @param props - The component's props.
 * @param props.state - A review state.
 * @param props.message - The commit message the user has written, if any.
 * @param props.onMessage - Called with the new message.
 * @returns The review.
 * @example
 * <ReviewPanel state={state} message="" onMessage={setMessage} />
 */
export const ReviewPanel = ({
  state,
  message,
  onMessage,
}: {
  state: Extract<EditState, { status: "review" }>;
  message: string;
  onMessage: (message: string) => void;
}): ReactElement => (
  <section aria-labelledby="review" className={`${CARD} flex flex-col gap-4 p-5`}>
    <h2 id="review" className="text-lg font-semibold tracking-tight">
      Review the changes
    </h2>
    {state.warnings.length > 0 && (
      <div className="flex flex-col gap-1 rounded-xl bg-warn/10 px-4 py-3 text-sm">
        <p className="font-medium">Worth a look, but they do not stop the save:</p>
        <ul className="list-disc pl-5 text-muted">
          {state.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </div>
    )}
    {state.diffs.map((diff) => (
      <FileChanges key={diff.path} diff={diff} />
    ))}
    <div className="flex flex-col gap-1">
      <label htmlFor="message" className="text-sm font-medium">
        Commit message
      </label>
      <input
        id="message"
        name="message"
        value={message}
        placeholder={state.defaultMessage}
        onChange={(event) => onMessage(event.target.value)}
        className={FIELD}
        autoComplete="off"
        maxLength={4000}
      />
    </div>
  </section>
);
