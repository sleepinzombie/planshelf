/**
 * @file Keeps a live preview of the text being edited. It asks the server to render the text a
 * short while after the last keystroke, with the same pipeline the document page uses, and ignores
 * an answer that has been overtaken by a newer one. Nothing is rendered in the browser from the
 * text itself, so the preview is as safe as the page.
 *
 * The answer holds parts of the page that React loads lazily. Shown as an ordinary update, React
 * would suspend and hide everything already on the screen behind the route's loading skeleton until
 * they arrived, which blurs the field being typed in and scrolls the page to the top. Showing it
 * inside a transition makes React keep what is on the screen until the new preview is ready.
 */

"use client";

import { startTransition, useEffect, useRef, useState, type ReactNode } from "react";

import { previewMarkdown } from "./preview-action";

/**
 * How long to wait after the last keystroke before asking for a preview, in milliseconds. Every
 * request is a function invocation on the host, so this is long enough that typing a sentence costs
 * one request, not several, and short enough that the preview still feels attached to the text.
 */
const DELAY_MS = 800;

/** The preview, or why there is none. */
export type Preview = {
  /** The rendered text, or null before the first answer. */
  content: ReactNode;
  /** Whether the preview could not be made. */
  failed: boolean;
};

/**
 * Renders the text on the server, after a pause in typing.
 * @param body - The text being edited.
 * @returns The latest preview.
 * @example
 * const { content, failed } = usePreview(text);
 */
export const usePreview = (body: string): Preview => {
  const [preview, setPreview] = useState<Preview>({ content: null, failed: false });
  // The text the preview on the screen is of, so the same text is not sent again, such as when an
  // edit is undone. Null before the first answer, and the first request is sent at once.
  const shown = useRef<string | null>(null);

  useEffect(() => {
    if (body === shown.current) {
      return undefined;
    }
    let current = true;
    const timer = setTimeout(
      () => {
        previewMarkdown(body).then(
          (content) => {
            if (current) {
              shown.current = body;
              startTransition(() => setPreview({ content, failed: false }));
            }
          },
          () => {
            if (current) {
              startTransition(() => setPreview((before) => ({ ...before, failed: true })));
            }
          },
        );
      },
      shown.current === null ? 0 : DELAY_MS,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [body]);

  return preview;
};
