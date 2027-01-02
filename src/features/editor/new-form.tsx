/**
 * @file The New page's form. The fields, the text and the commit message are controlled by this
 * component, so a review or a save that does not go through leaves everything as the user typed it.
 * How the form is sent, and when a review is stale, is in the session hook it shares with the editor.
 * The server works out the file, the index and the date again on every save from what GitHub holds,
 * so nothing the review showed is trusted either.
 */

"use client";

import { useState, type ReactElement } from "react";

import { ActionBar } from "./action-bar";
import { BodyEditor } from "./body-editor";
import { createEntry } from "./create-action";
import { FailureNotice } from "./failure-notice";
import type { ReplaceChoice } from "./load-new";
import { NewFields } from "./new-fields";
import { initialDraft, type NewDraft } from "./new-draft";
import { ReviewPanel } from "./review-panel";
import { useEditSession } from "./use-edit-session";

/**
 * Renders the form.
 * @param props - The component's props.
 * @param props.base - The commit the page was loaded at, which the save checks again.
 * @param props.projects - The projects that exist.
 * @param props.choices - Every plan and doc, for the choice of what this one replaces.
 * @param props.today - Today's date, which a plan's file name carries.
 * @param props.canSave - Whether saving is set up on this deployment.
 * @returns The form.
 * @example
 * <NewForm base={sha} projects={projects} choices={choices} today="2026-01-02" canSave />
 */
export const NewForm = ({
  base,
  projects,
  choices,
  today,
  canSave,
}: {
  base: string;
  projects: readonly string[];
  choices: readonly ReplaceChoice[];
  today: string;
  canSave: boolean;
}): ReactElement => {
  const [loadedAt] = useState(base);
  const [draft, setDraft] = useState<NewDraft>(() => initialDraft(projects));
  const [message, setMessage] = useState("");
  const { state, pending, reviewing, barState, results, onSubmit, noteReview } = useEditSession(
    createEntry,
    JSON.stringify(draft),
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <input type="hidden" name="base" value={loadedAt} />
      <NewFields
        draft={draft}
        projects={projects}
        choices={choices}
        today={today}
        onChange={(change) => setDraft((before) => ({ ...before, ...change }))}
      />
      <BodyEditor
        value={draft.body}
        onChange={(body) => setDraft((before) => ({ ...before, body }))}
      />
      <div ref={results} className="flex scroll-mt-16 flex-col gap-3.5">
        {state.status === "failed" && (
          <FailureNotice
            state={state}
            reopen={{ href: "/new", label: "Start again from the latest" }}
          />
        )}
        {reviewing && state.status === "review" && (
          <ReviewPanel state={state} message={message} onMessage={setMessage} />
        )}
      </div>
      <ActionBar
        cancelHref="/entries"
        state={barState}
        disabled={pending || !canSave}
        onReview={noteReview}
      />
    </form>
  );
};
