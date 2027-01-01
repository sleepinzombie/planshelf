/**
 * @file The top of a page about a document: a pill with its status and where it belongs, and its title.
 * Reading it, its log, its changes, its history and a comparison all start with it. Everything that
 * comes from the file is shown as text, never as markup of its own.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { StatusBadge } from "@/components/ui/status-badge";
import { entryLabel, type Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { listHref } from "@/lib/navigation/hrefs";

/** The id of the document's title, which the button back to the top moves to. */
export const TITLE_ID = "page-title";

/**
 * Renders the top of a page about a document.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The entry's fields. Null for the README, which has none.
 * @param props.children - A line under the title, such as the file's path.
 * @returns The header.
 * @example
 * <DocumentHeader title={title} entry={entry} />
 */
export const DocumentHeader = ({
  title,
  entry,
  children,
}: {
  title: string;
  entry: Entry | null;
  children?: ReactNode;
}): ReactElement => (
  <header className="flex flex-col items-start gap-3">
    {entry && (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-line bg-card px-3.5 py-1 text-sm text-muted shadow-card">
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
    <h1
      id={TITLE_ID}
      tabIndex={-1}
      className="text-3xl leading-[1.12] font-semibold tracking-[-0.04em] text-balance break-words outline-none sm:text-[2.75rem]"
    >
      {title}
    </h1>
    {children}
  </header>
);
