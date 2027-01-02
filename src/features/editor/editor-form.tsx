/**
 * @file The editor's form. The front matter fields, the text and the commit message are controlled
 * by this component, so a review or a save that does not go through leaves everything as the user
 * typed it. How the form is sent, and when a review is stale, is in the session hook it shares with
 * the New page. The server works out the files again on every save from what GitHub holds, so
 * nothing the review showed is trusted either.
 */

"use client";

import { useState, type ReactElement } from "react";

import type { EntryType } from "@/lib/catalog/entries";
import { editHref, historyHref, viewHref } from "@/lib/navigation/hrefs";

import { ActionBar } from "./action-bar";
import { BodyEditor } from "./body-editor";
import { editEntry } from "./edit-action";
import { FailureNotice } from "./failure-notice";
import { FrontMatterFields } from "./front-matter-fields";
import { ReviewPanel } from "./review-panel";
import { useEditSession } from "./use-edit-session";

/**
 * Renders the form.
 * @param props - The component's props.
 * @param props.type - Whether the entry is a plan or a doc.
 * @param props.path - The entry's path.
 * @param props.base - The commit the entry was read at, which the save checks again.
 * @param props.keys - The front matter keys a person may change.
 * @param props.fields - The front matter values as written.
 * @param props.body - The text below the front matter.
 * @param props.canSave - Whether saving is set up on this deployment.
 * @returns The form.
 * @example
 * <EditorForm type="plan" path={path} base={sha} keys={keys} fields={fields} body={body} canSave />
 */
export const EditorForm = ({
  type,
  path,
  base,
  keys,
  fields,
  body,
  canSave,
}: {
  type: EntryType;
  path: string;
  base: string;
  keys: readonly string[];
  fields: Readonly<Record<string, string>>;
  body: string;
  canSave: boolean;
}): ReactElement => {
  const [loadedAt] = useState(base);
  const [values, setValues] = useState<Record<string, string>>({ ...fields });
  const [text, setText] = useState(body);
  const [message, setMessage] = useState("");
  const { state, pending, reviewing, barState, results, onSubmit, noteReview } = useEditSession(
    editEntry,
    JSON.stringify([values, text]),
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <input type="hidden" name="path" value={path} />
      <input type="hidden" name="base" value={loadedAt} />
      <FrontMatterFields
        type={type}
        keys={keys}
        values={values}
        onChange={(key, value) => setValues((before) => ({ ...before, [key]: value }))}
      />
      <BodyEditor value={text} onChange={setText} />
      <div ref={results} className="flex scroll-mt-16 flex-col gap-3.5">
        {state.status === "failed" && (
          <FailureNotice
            state={state}
            reopen={{ href: editHref(path), label: "Open the latest version" }}
            history={historyHref(path)}
          />
        )}
        {reviewing && state.status === "review" && (
          <ReviewPanel state={state} message={message} onMessage={setMessage} />
        )}
      </div>
      <ActionBar
        cancelHref={viewHref(path)}
        state={barState}
        disabled={pending || !canSave}
        onReview={noteReview}
      />
    </form>
  );
};
