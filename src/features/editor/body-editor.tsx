/**
 * @file The body of the entry as a plain textarea with a live preview beside it. The textarea takes
 * text and gives text back through one callback, so a richer editor can take its place later
 * without the rest of the form changing. Both panes have a fixed height and scroll on their own, so a
 * long document does not make the page as tall as the preview, which made the page jump to the top
 * whenever the preview changed.
 */

"use client";

import { useState, type ReactElement } from "react";
import { useMediaQuery } from "@altalyst/hookify";

import { FIELD } from "@/components/ui/styles";

import { usePreview } from "./use-preview";
import { useScrollSync } from "./use-scroll-sync";

// Where the two panes sit side by side. Below it they stack, and there is nothing to line up.
const SIDE_BY_SIDE = "(min-width: 64rem)";

/**
 * Renders the textarea and the preview.
 * @param props - The component's props.
 * @param props.value - The text below the front matter.
 * @param props.onChange - Called with the new text.
 * @returns The two panes.
 * @example
 * <BodyEditor value={text} onChange={setText} />
 */
export const BodyEditor = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}): ReactElement => {
  const { content, failed } = usePreview(value);
  const [follow, setFollow] = useState(true);
  const sideBySide = useMediaQuery(SIDE_BY_SIDE);
  const { textRef, previewRef, onTextScroll, onPreviewScroll } = useScrollSync({
    active: follow && sideBySide,
    content,
    lineCount: value.split("\n").length,
  });
  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="body" className="text-sm font-medium">
            Text
          </label>
          <label className="hidden items-center gap-1.5 text-sm text-muted lg:flex">
            <input
              type="checkbox"
              checked={follow}
              onChange={(event) => setFollow(event.target.checked)}
            />
            Scroll the preview with the text
          </label>
        </div>
        <textarea
          id="body"
          ref={textRef}
          onScroll={onTextScroll}
          name="body"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD} h-[70vh] min-h-[24rem] resize-y rounded-2xl! px-4! py-3! font-mono leading-relaxed`}
          spellCheck
          wrap="soft"
        />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">Preview</h2>
        <div
          ref={previewRef}
          onScroll={onPreviewScroll}
          className="h-[70vh] min-h-[24rem] overflow-auto rounded-2xl border border-line bg-surface px-4 py-3"
          aria-live="off"
        >
          {content ?? <p className="text-sm text-muted">The preview appears here.</p>}
          {failed && (
            <p role="status" className="mt-2 text-sm text-muted">
              The preview could not be updated. Your text is safe.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
