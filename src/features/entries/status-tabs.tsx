/**
 * @file The tabs over the list, one for each status that has entries. They are links that change only
 * the status, so each view keeps its own address. They wrap over several lines on a phone, so none is
 * hidden behind a scroll.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { STATUS_COLOURS, UNKNOWN_STATUS_COLOUR } from "@/components/ui/status-colours";
import { ALL_STATUSES } from "@/lib/navigation/hrefs";

import type { StatusTab } from "./list-view";
import { PendingMark } from "./pending-mark";

/** What the tabs that show several statuses are called. */
const NAMES: Readonly<Record<string, string>> = { "": "Worth reading", [ALL_STATUSES]: "All" };

/**
 * Renders the tabs.
 * @param props - The component's props.
 * @param props.tabs - The tabs to show.
 * @returns The tabs.
 * @example
 * <StatusTabs tabs={listView(entries, filters).tabs} />
 */
export const StatusTabs = ({ tabs }: { tabs: readonly StatusTab[] }): ReactElement => (
  <nav aria-label="Status">
    <ul className="flex flex-wrap gap-1.5">
      {tabs.map(({ status, count, current, href }) => (
        <li key={status}>
          <Link
            prefetch={false}
            href={href}
            scroll={false}
            aria-current={current ? "page" : undefined}
            className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-sm shadow-card transition-colors not-aria-[current=page]:hover:bg-raised aria-[current=page]:border-transparent aria-[current=page]:bg-foreground aria-[current=page]:font-medium aria-[current=page]:text-surface"
          >
            {NAMES[status] ?? (
              <>
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${(STATUS_COLOURS[status] ?? UNKNOWN_STATUS_COLOUR).dot}`}
                />
                <span className="max-w-48 truncate capitalize">{status}</span>
              </>
            )}{" "}
            <span className="text-xs font-normal tabular-nums opacity-70">{count}</span>
            <PendingMark />
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);
