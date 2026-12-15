/**
 * @file One entry in the list: its title, summary and path, its project and type, its status and its date.
 * Everything that comes from the file is shown as text, never as markup.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { entryDate, type Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { formatDate } from "@/lib/format/date";
import { viewHref } from "@/lib/navigation/hrefs";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * Renders one row of the list.
 * @param props - The component's props.
 * @param props.entry - The entry.
 * @returns The row, which links to the entry's page.
 * @example
 * <EntryRow entry={entry} />
 */
export const EntryRow = ({ entry }: { entry: Entry }): ReactElement => (
  <li>
    <Link
      prefetch={false}
      href={viewHref(entry.path)}
      className="flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-raised sm:flex-row sm:items-center sm:gap-4"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium break-words">{entry.title}</span>
        {entry.summary && (
          <span className="line-clamp-2 text-sm break-words text-muted">{entry.summary}</span>
        )}
        <span className="text-xs break-all text-muted">{entry.path}</span>
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted sm:shrink-0">
        <span>
          {entry.project} ·{" "}
          {entry.type === "plan" ? "plan" : `doc${entry.kind ? `, ${entry.kind}` : ""}`}
        </span>
        <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
        <span className="whitespace-nowrap tabular-nums">
          {formatDate(entryDate(entry))}
          <span className="sr-only">{entry.type === "plan" ? " (started)" : " (updated)"}</span>
        </span>
      </span>
    </Link>
  </li>
);
