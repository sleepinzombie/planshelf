/**
 * @file The text of a log entry, cut off after three lines with a control that shows the rest. The
 * server cannot know how long the text is on the reader's screen, so it renders all of it. Once the
 * page is live the text is cut off, and the control appears only when something is hidden, so a
 * reader without a script still gets the whole entry.
 */

"use client";

import { useHydrated, useOverflows } from "@altalyst/hookify";
import { useId, useRef, useState, type ReactElement, type ReactNode } from "react";

/**
 * Renders an entry's text.
 * @param props - The component's props.
 * @param props.children - The entry's rendered text.
 * @returns The text and, when part of it is hidden, the control that shows it.
 * @example
 * <CollapsibleEntry>{renderMarkdown(body).content}</CollapsibleEntry>
 */
export const CollapsibleEntry = ({ children }: { children: ReactNode }): ReactElement => {
  const id = useId();
  const body = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const hydrated = useHydrated();
  // While the entry is open it cannot overflow, so the last answer is kept until it is closed.
  const { overflows } = useOverflows({ target: body, enabled: hydrated && !expanded });
  // The height is three lines of the wrapper's line height, so the Markdown inside takes its size and
  // line height from the wrapper, or the third line would be cut through.
  return (
    <div className="flex flex-col items-start gap-1">
      <div
        ref={body}
        id={id}
        className={`markdown-compact min-w-0 self-stretch leading-[1.75] ${hydrated && !expanded ? "max-h-[3lh] overflow-hidden" : ""}`}
      >
        {children}
      </div>
      {hydrated && (overflows || expanded) && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded((open) => !open)}
          className="text-xs font-medium text-accent hover:underline"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
};
