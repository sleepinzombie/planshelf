/**
 * @file The top of a document: its title, and a line with its status and where it belongs. Everything
 * that comes from the file is shown as text, never as markup of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { StatusBadge } from "@/components/ui/status-badge";
import { entryLabel, type Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { listHref } from "@/lib/navigation/hrefs";

import { TITLE_ID } from "./back-to-top";

/**
 * Renders the top of a document.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The entry's fields. Null for the README, which has none.
 * @param props.beside - Whether the page has a side panel that says the same as the line on a wide
 * screen, where the line is then left out.
 * @returns The header.
 * @example
 * <DocumentHeader title={title} entry={entry} beside />
 */
export const DocumentHeader = ({
  title,
  entry,
  beside = false,
}: {
  title: string;
  entry: Entry | null;
  beside?: boolean;
}): ReactElement => (
  <header className="flex flex-col gap-2">
    <h1
      id={TITLE_ID}
      tabIndex={-1}
      className="text-3xl font-semibold tracking-tight text-balance break-words outline-none"
    >
      {title}
    </h1>
    {entry && (
      <div
        className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted ${beside ? "xl:hidden" : ""}`}
      >
        <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
        <span>
          {entryLabel(entry)} in{" "}
          <Link
            prefetch={false}
            href={listHref({ project: entry.project })}
            className="text-foreground hover:underline"
          >
            {entry.project}
          </Link>
        </span>
      </div>
    )}
  </header>
);
