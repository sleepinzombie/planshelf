/**
 * @file Finds where each source line is in the editor's two panes, on demand. A measurement reads
 * the layout, so it is made only when a scroll needs it and is kept until the text or the size of
 * the pane changes.
 */
"use client";

import { useCallback, useRef, type RefObject } from "react";

import { measurePreviewAnchors, measureTextAnchors } from "./measure-panes";
import type { Anchor } from "./scroll-map";

/** What a measurement was made of, so it is only made again when one of these changes. */
type Cached = { key: string; anchors: Anchor[] };

/**
 * Returns a measurement, made again when its key has changed.
 * @param cache - Where the last measurement is kept.
 * @param key - What the measurement depends on.
 * @param measure - Makes the measurement.
 * @returns The anchors.
 */
const cached = (
  cache: RefObject<Cached | null>,
  key: string,
  measure: () => Anchor[],
): Anchor[] => {
  if (cache.current?.key !== key) {
    cache.current = { key, anchors: measure() };
  }
  return cache.current.anchors;
};

/** The two panes and what is known about where their lines are. */
export type PaneAnchors = {
  /** For the textarea. */
  textRef: RefObject<HTMLTextAreaElement | null>;
  /** For the element that scrolls the preview. */
  previewRef: RefObject<HTMLDivElement | null>;
  /** Where each source line starts in the textarea. Empty before it is on the screen. */
  textAnchors: () => Anchor[];
  /** Where each marked block starts in the preview. Empty before it is on the screen. */
  previewAnchors: () => Anchor[];
  /** Forgets the preview's measurement, such as when a new preview has replaced it. */
  forgetPreview: () => void;
};

/**
 * Holds the two panes and measures them when asked.
 * @param lineCount - How many lines the text has, for the end of the preview.
 * @returns The panes and the measurements.
 * @example
 * const { textRef, previewRef, textAnchors } = usePaneAnchors(120);
 */
export const usePaneAnchors = (lineCount: number): PaneAnchors => {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const textCache = useRef<Cached | null>(null);
  const previewCache = useRef<Cached | null>(null);

  const textAnchors = useCallback((): Anchor[] => {
    const el = textRef.current;
    return el
      ? cached(textCache, `${el.clientWidth}|${el.scrollHeight}|${el.value}`, () =>
          measureTextAnchors(el),
        )
      : [];
  }, []);

  const previewAnchors = useCallback((): Anchor[] => {
    const el = previewRef.current;
    return el
      ? cached(previewCache, `${el.clientWidth}|${el.scrollHeight}|${lineCount}`, () =>
          measurePreviewAnchors(el, lineCount),
        )
      : [];
  }, [lineCount]);

  const forgetPreview = useCallback(() => {
    previewCache.current = null;
  }, []);

  return { textRef, previewRef, textAnchors, previewAnchors, forgetPreview };
};
