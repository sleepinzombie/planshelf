/**
 * @file The editor's form. The front matter fields, the text and the commit message are controlled
 * by this component, so a review or a save that does not go through leaves everything as the user
 * typed it. The form is sent from a submit handler instead of through the form's own `action`,
 * because React resets a form after its action runs, and a reset puts a drop-down back to the value
 * it had when the page loaded while the state still holds the user's choice, so the next post would
 * send the old one. The buttons are in a bar that sticks to the bottom of the window, because the page
 * is long and a review opens far below the text. A change after a review hides the review, because its changes no longer
 * describe what would be saved. The server works out the files again on every save from what GitHub
 * holds, so nothing the review showed is trusted either.
 */

"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactElement,
  type SubmitEvent,
} from "react";

import type { EntryType } from "@/lib/catalog/entries";

import { ActionBar, type BarState } from "./action-bar";
import { BodyEditor } from "./body-editor";
import { editEntry } from "./edit-action";
import { IDLE, type EditState } from "./edit-state";
import { FailureNotice } from "./failure-notice";
import { FrontMatterFields } from "./front-matter-fields";
import { ReviewPanel } from "./review-panel";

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
  const [state, action] = useActionState<EditState, FormData>(editEntry, IDLE);
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState<Record<string, string>>({ ...fields });
  const [text, setText] = useState(body);
  const [message, setMessage] = useState("");
  const [reviewedDraft, setReviewedDraft] = useState<string | null>(null);
  const draft = JSON.stringify([values, text]);
  const [original] = useState(() => JSON.stringify([fields, body]));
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
   * Sends the form to the server action, with the button that was pressed, which says whether to
   * review or to save.
   * @param event - The form's submit event.
   */
  const onSubmit = (event: SubmitEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const data = new FormData(event.currentTarget, event.nativeEvent.submitter);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <input type="hidden" name="path" value={path} />
      <input type="hidden" name="base" value={base} />
      <FrontMatterFields
        type={type}
        keys={keys}
        values={values}
        onChange={(key, value) => setValues((before) => ({ ...before, [key]: value }))}
      />
      <BodyEditor value={text} onChange={setText} />
      <div ref={results} className="flex scroll-mt-16 flex-col gap-6">
        {state.status === "failed" && <FailureNotice state={state} path={path} />}
        {reviewing && state.status === "review" && (
          <ReviewPanel state={state} message={message} onMessage={setMessage} />
        )}
      </div>
      <ActionBar
        path={path}
        state={barState}
        disabled={pending || !canSave}
        onReview={() => setReviewedDraft(draft)}
      />
    </form>
  );
};
