/**
 * @file The server action behind the live preview. It renders the text being edited with the same
 * Markdown pipeline the document page uses, so what the preview shows is what the page will show
 * and nothing is ever inserted as raw HTML. It reads nothing from the repository and only the
 * signed-in user can call it, like every action.
 */

"use server";

import type { ReactElement } from "react";

import { renderPreview } from "@/components/markdown/preview";
import { requireUser } from "@/lib/auth/viewer";

import { MAX_BODY_CHARS } from "./edit-input";

/**
 * Renders the body of an entry for the preview.
 * @param body - The text being edited, without front matter.
 * @returns The rendered text, or a short note when there is too much of it.
 */
export const previewMarkdown = async (body: string): Promise<ReactElement> => {
  await requireUser();
  if (typeof body !== "string" || body.length > MAX_BODY_CHARS) {
    return <p className="text-sm text-muted">The text is too long to preview.</p>;
  }
  return renderPreview(body);
};
