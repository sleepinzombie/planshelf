/**
 * @file One entry in the list: its title and summary, and then its type, its status and its date, which
 * line up from one row to the next where the list is wide and follow the summary where it is narrow.
 * That is the list's own width and not the window's, because a preview can take a part of it.
 * Everything that comes from the file is shown as text, never as markup.
 */

import type { ReactElement } from "react";

import { StatusBadge } from "@/components/ui/status-badge";
import { entryDate, entryLabel, type Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { formatDate } from "@/lib/format/date";

import { RowLink } from "./preview/preview-area";

/**
 * Renders one row of the list.
 * @param props - The component's props.
 * @param props.entry - The entry.
 * @param props.colour - The class with the project's colour, to name the project in the row. Left out
 * where the page already says which project it is.
 * @returns The row, which links to the entry's page.
 * @example
 * <EntryRow entry={entry} colour="bg-project-1" />
 */
export const EntryRow = ({ entry, colour }: { entry: Entry; colour?: string }): ReactElement => (
  <li>
    <RowLink
      path={entry.path}
      className="grid items-center gap-x-4 gap-y-1.5 px-4 py-2.5 -outline-offset-2! transition-colors scroll-my-16 hover:bg-raised @min-[38rem]:grid-cols-[minmax(0,1fr)_7rem_5.5rem_8rem] @4xl:grid-cols-[minmax(0,1fr)_11rem_6rem_8rem] xl:aria-[current=true]:bg-raised xl:aria-[current=true]:shadow-[inset_3px_0_0_var(--color-accent)]"
    >
      <span className="flex min-w-0 flex-col">
        <span className="font-medium break-words">{entry.title}</span>
        {entry.summary && (
          <span className="line-clamp-2 text-sm break-words text-muted @min-[38rem]:line-clamp-1">
            {entry.summary}
          </span>
        )}
      </span>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted @min-[38rem]:contents">
        <span className="flex min-w-0 flex-wrap gap-x-4 @min-[38rem]:flex-col @min-[38rem]:flex-nowrap">
          {colour && (
            <span className="flex min-w-0 items-center gap-1.5 text-foreground">
              <span aria-hidden="true" className={`size-2 shrink-0 rounded-sm ${colour}`} />
              <span className="truncate">{entry.project}</span>
            </span>
          )}
          <span>
            {entryLabel(entry)}
            {entry.type === "doc" && entry.kind ? `, ${entry.kind}` : ""}
          </span>
        </span>
        <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
        <span className="whitespace-nowrap tabular-nums @min-[38rem]:text-right">
          {formatDate(entryDate(entry))}
          <span className="sr-only">{entry.type === "plan" ? " (started)" : " (updated)"}</span>
        </span>
      </span>
    </RowLink>
  </li>
);
