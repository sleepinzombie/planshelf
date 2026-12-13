/**
 * @file The table of contents beside a document. On a wide screen it is a list that stays in view.
 * On a phone it is folded away, because the full list would push the document itself off the
 * screen. Both are in the page, and the stylesheet shows one of them.
 */

import type { ReactElement } from "react";

import type { Heading } from "@/lib/markdown/toc";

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
    <>
      <details className="rounded-xl border border-line bg-surface px-3 text-sm lg:hidden">
        <summary className="cursor-pointer py-3 font-semibold">On this page</summary>
        <nav aria-label="On this page (short screens)" className="pb-3">
          <TocList shown={shown} />
        </nav>
      </details>
      <nav
        aria-label="On this page"
        className="hidden border-l border-line pl-4 text-sm lg:sticky lg:top-20 lg:block lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto"
      >
        <h2 className="mb-2 text-xs font-medium tracking-wider text-muted uppercase">
          On this page
        </h2>
        <TocList shown={shown} />
      </nav>
    </>
  );
};
