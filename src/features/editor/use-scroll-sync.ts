/**
 * @file Makes the editor's text and its preview scroll together. A scroll in one pane finds the
 * source line at its top and puts the same line at the top of the other, using where each source line
 * is in each pane (see `use-pane-anchors.ts`). A new preview replaces the old one, which would move
 * what is on the screen, so the place is put back by source line.
 */
"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type RefObject,
  type UIEventHandler,
} from "react";

import { usePaneAnchors } from "./use-pane-anchors";
import { followOffset, lineAt, topFor } from "./scroll-map";

/** What the two panes need. */
export type SyncedPanes = {
  textRef: RefObject<HTMLTextAreaElement | null>;
  previewRef: RefObject<HTMLDivElement | null>;
  onTextScroll: UIEventHandler;
  onPreviewScroll: UIEventHandler;
};

/**
 * Says how far each of two elements can scroll.
 * @param from - The element that was scrolled.
 * @param to - The element to move.
 * @returns The farthest each can go.
 */
const limitsOf = (from: HTMLElement, to: HTMLElement): { from: number; to: number } => ({
  from: from.scrollHeight - from.clientHeight,
  to: to.scrollHeight - to.clientHeight,
});

/**
 * Keeps the two panes at the same place in the text.
 * @param options - What to follow.
 * @param options.active - Whether to sync at all, which is off when the person switched it off or
 * the panes are stacked.
 * @param options.content - The preview on the screen, which changes when a new one arrives.
 * @param options.lineCount - How many lines the text has.
 * @returns The refs and the scroll handlers for the two panes.
 * @example
 * const { textRef, previewRef, onTextScroll, onPreviewScroll } = useScrollSync({
 *   active: true, content, lineCount: 120,
 * });
 */
export const useScrollSync = ({
  active,
  content,
  lineCount,
}: {
  active: boolean;
  content: ReactNode;
  lineCount: number;
}): SyncedPanes => {
  const { textRef, previewRef, textAnchors, previewAnchors, forgetPreview } =
    usePaneAnchors(lineCount);
  // The pane a programmatic scroll is about to be reported for, so its event is not taken for a
  // person scrolling it.
  const echo = useRef<"text" | "preview" | null>(null);
  // The line at the top of the preview when it was last scrolled, to put back after an update.
  const previewLine = useRef(1);

  const move = useCallback((el: HTMLElement, top: number, who: "text" | "preview") => {
    if (Math.abs(el.scrollTop - top) < 1) {
      return;
    }
    echo.current = who;
    el.scrollTop = top;
    // The scroll event for this change comes on a later frame, so the mark is cleared after two.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (echo.current === who) {
          echo.current = null;
        }
      }),
    );
  }, []);

  const onTextScroll = useCallback<UIEventHandler>(() => {
    const [from, to] = [textRef.current, previewRef.current];
    if (echo.current === "text") {
      echo.current = null;
    } else if (active && from && to) {
      const top = followOffset(textAnchors(), previewAnchors(), from.scrollTop, limitsOf(from, to));
      move(to, top, "preview");
    }
  }, [active, move, textRef, previewRef, textAnchors, previewAnchors]);

  const onPreviewScroll = useCallback<UIEventHandler>(() => {
    const [from, to] = [previewRef.current, textRef.current];
    if (from) {
      previewLine.current = lineAt(previewAnchors(), from.scrollTop);
    }
    if (echo.current === "preview") {
      echo.current = null;
    } else if (active && from && to) {
      const top = followOffset(previewAnchors(), textAnchors(), from.scrollTop, limitsOf(from, to));
      move(to, top, "text");
    }
  }, [active, move, textRef, previewRef, textAnchors, previewAnchors]);

  // A new preview has new blocks at new heights. With syncing on, the text decides where the
  // preview is. With it off, the preview goes back to the line it was showing.
  useLayoutEffect(() => {
    const [text, pane] = [textRef.current, previewRef.current];
    forgetPreview();
    if (!text || !pane) {
      return;
    }
    if (active) {
      const top = followOffset(
        textAnchors(),
        previewAnchors(),
        text.scrollTop,
        limitsOf(text, pane),
      );
      move(pane, top, "preview");
    } else if (previewAnchors().length > 1) {
      move(pane, topFor(previewAnchors(), previewLine.current), "preview");
    }
  }, [content, active, move, textRef, previewRef, textAnchors, previewAnchors, forgetPreview]);

  return { textRef, previewRef, onTextScroll, onPreviewScroll };
};
