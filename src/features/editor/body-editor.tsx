/**
 * @file The body of the entry as a plain textarea with a live preview beside it. The textarea takes
 * text and gives text back through one callback, so a richer editor can take its place later
 * without the rest of the form changing. Both panes have a fixed height and scroll on their own, so a
 * long document does not make the page as tall as the preview, which made the page jump to the top
 * whenever the preview changed.
 */

"use client";

import type { ReactElement } from "react";

import { FIELD } from "@/components/ui/styles";

import { usePreview } from "./use-preview";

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
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-1">
        <label htmlFor="body" className="text-sm font-medium">
          Text
        </label>
        <textarea
          id="body"
          name="body"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${FIELD} h-[70vh] min-h-[24rem] resize-y font-mono leading-relaxed`}
          spellCheck
          wrap="soft"
        />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium">Preview</h2>
        <div
          className="h-[70vh] min-h-[24rem] overflow-auto rounded-lg border border-line bg-surface px-4 py-3"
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
