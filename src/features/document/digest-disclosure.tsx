/**
 * @file The collapsible frame of a document's digest. The server cannot know how wide the screen
 * is, so the panel starts closed and opens itself on a wide screen once the page has loaded. A
 * phone keeps it closed, so the digest never pushes the document off the screen, and without a
 * script it is a plain, working disclosure.
 */

"use client";

import { useEffect, useRef, type ReactElement, type ReactNode } from "react";

/** The width from which the panel opens by itself, the same as where the table of contents moves aside. */
const WIDE_SCREEN = "(min-width: 1024px)";

/**
 * Renders the frame.
 * @param props - The component's props.
 * @param props.overview - What is always visible: the title and the overall progress.
 * @param props.children - What opens and closes.
 * @returns The panel.
 * @example
 * <DigestDisclosure overview={<span>Digest</span>}>The summary</DigestDisclosure>
 */
export const DigestDisclosure = ({
  overview,
  children,
}: {
  overview: ReactNode;
  children: ReactNode;
}): ReactElement => {
  const panel = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (panel.current && window.matchMedia(WIDE_SCREEN).matches) {
      panel.current.open = true;
    }
  }, []);

  return (
    <details ref={panel} className="group rounded-xl border border-line bg-surface text-sm">
      <summary className="cursor-pointer list-none px-4 py-3 marker:hidden [&::-webkit-details-marker]:hidden">
        {overview}
      </summary>
      <div className="flex flex-col gap-4 border-t border-line px-4 py-4">{children}</div>
    </details>
  );
};
