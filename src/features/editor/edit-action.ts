/**
 * @file The server action behind the editor's two buttons. It runs on the server when the form is
 * posted. Next.js accepts it only by POST and compares the request's origin with the host, the
 * session cookie is `SameSite=Lax`, and the request gate has already checked the session and
 * refreshed the token if it was about to expire. The action checks the session and the allowlist
 * again, like every page and route handler. On a save it redirects to the document; otherwise it
 * answers with a state the form shows, and the form keeps what the user typed.
 */

"use server";

import { redirect } from "next/navigation";

import { requireAccessToken, requireUser } from "@/lib/auth/viewer";
import { viewHref } from "@/lib/navigation/hrefs";

import { parseEditForm } from "./edit-input";
import type { EditState } from "./edit-state";
import { performEdit } from "./perform-edit";

/**
 * Reviews or saves an edit.
 * @param _previous - The state the form had, which the action does not need.
 * @param form - The posted form.
 * @returns The review, or why the save did not go ahead. A save that goes through redirects.
 */
export const editEntry = async (_previous: EditState, form: FormData): Promise<EditState> => {
  await requireUser();
  const parsed = parseEditForm(form);
  if (!parsed.ok) {
    return { status: "failed", reason: "invalid", problems: [parsed.problem], findings: [] };
  }
  const outcome = await performEdit(parsed.value, await requireAccessToken());
  if (outcome.status === "saved") {
    redirect(viewHref(outcome.path));
  }
  return outcome;
};
