/**
 * @file The table of contents in a document's side panel.
 */

import type { ReactElement } from "react";

import type { Heading } from "@/lib/markdown/toc";

import { PANEL_HEADING } from "@/components/ui/styles";
import { TocList } from "./toc-list";

/** The deepest heading level the table of contents lists. Deeper ones are rarely what you jump to. */
const MAX_TOC_LEVEL = 4;

/**
 * Renders the table of contents.
 * @param props - The component's props.
 * @param props.headings - The document's headings.
 * @returns The list of links, or nothing when there are none to show.
 * @example
 * <TableOfContents headings={headings} />
 */
export const TableOfContents = ({
  headings,
}: {
  headings: readonly Heading[];
}): ReactElement | null => {
  const shown = headings.filter((heading) => heading.level > 1 && heading.level <= MAX_TOC_LEVEL);
  if (shown.length === 0) {
    return null;
  }
  return (
    <nav aria-label="On this page" className="flex flex-col gap-2">
      <h2 className={PANEL_HEADING}>On this page</h2>
      <TocList shown={shown} />
    </nav>
  );
};
