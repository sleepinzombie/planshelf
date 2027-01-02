/**
 * @file Text with the words that were searched for marked, which the search page and the command palette
 * show. The marks are elements built from the split text, never HTML.
 */

import type { ReactElement } from "react";

import type { Segment } from "@/lib/catalog/search";

/**
 * Renders text with the words that matched marked.
 * @param props - The component's props.
 * @param props.segments - The text, split at the matches.
 * @returns The text, with each match in a `mark` element.
 * @example
 * <Marked segments={markWords("Retry policy", parseQuery("retry"))} />
 */
export const Marked = ({ segments }: { segments: readonly Segment[] }): ReactElement => (
  <>
    {segments.map((segment, index) =>
      segment.hit ? (
        <mark key={index} className="rounded-sm bg-warn/25 text-inherit">
          {segment.text}
        </mark>
      ) : (
        <span key={index}>{segment.text}</span>
      ),
    )}
  </>
);
