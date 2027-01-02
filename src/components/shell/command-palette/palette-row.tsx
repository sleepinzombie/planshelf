/**
 * @file One row of the palette's list: a page, a plan or doc that was found, or the link to all
 * the results. Everything that comes from a file is shown as text, never as markup.
 */

import type { ReactElement } from "react";

import { entryLabel } from "@/lib/catalog/entries";
import { markWords } from "@/lib/catalog/search";
import { Marked } from "@/components/ui/marked";
import { StatusBadge } from "@/components/ui/status-badge";

import type { PaletteRowContent } from "./palette";

/**
 * Renders what a row says.
 * @param props - The component's props.
 * @param props.content - What the row stands for.
 * @param props.terms - The words searched for, which are marked in the text around them.
 * @returns The row's content, without the list item around it.
 * @example
 * <PaletteRow content={{ kind: "page", label: "Dashboard" }} />
 */
export const PaletteRow = ({
  content,
  terms = [],
}: {
  content: PaletteRowContent;
  terms?: readonly string[];
}): ReactElement => {
  if (content.kind === "page") {
    return <span>{content.label}</span>;
  }
  if (content.kind === "all") {
    return <span className="text-accent">See all results for &ldquo;{content.query}&rdquo;</span>;
  }
  const { entry } = content;
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate font-medium">{entry.title}</span>
        <StatusBadge status={entry.status} known={entry.known} />
      </span>
      <span className="truncate text-xs text-muted">
        {entryLabel(entry)} in {entry.project}
        {entry.snippet && (
          <>
            {" · "}
            <Marked segments={markWords(entry.snippet, terms)} />
          </>
        )}
      </span>
    </span>
  );
};
