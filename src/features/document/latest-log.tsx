/**
 * @file The card that stands in a document's Read page where its log was: the latest few entries and a
 * link to the whole log. Entry text goes through the Markdown pipeline, so nothing that comes from
 * the file is ever markup of its own.
 *
 * The card is built from plain elements rather than lists, because the Markdown styles around it
 * would otherwise restyle them.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CollapsibleEntry } from "@/components/markdown/collapsible-entry";
import { LogTagBadges } from "@/components/markdown/log-tag-badges";
import { renderMarkdown } from "@/components/markdown/markdown";
import { formatDate } from "@/lib/format/date";
import type { RepoContext } from "@/lib/markdown/context";
import { latestOf } from "@/lib/markdown/log-groups";
import type { LogEntry } from "@/lib/markdown/log";

/** How many entries the card shows. */
export const LATEST_COUNT = 5;

/**
 * Renders the card.
 * @param props - The component's props.
 * @param props.entries - The log's entries, in file order.
 * @param props.href - Where the whole log is.
 * @param props.context - The repository the document is in, which the links and images in the
 * entries are pointed at.
 * @returns The card.
 * @example
 * <LatestLog entries={entries} href="/log/plans/example/a.md" context={context} />
 */
export const LatestLog = ({
  entries,
  href,
  context,
}: {
  entries: readonly LogEntry[];
  href: string;
  context: RepoContext;
}): ReactElement => (
  <div className="my-4 flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
    {latestOf(entries, LATEST_COUNT).map(({ entry, tags, date }, index) => (
      <div
        key={index}
        className={`flex flex-col gap-1 sm:flex-row sm:gap-4 ${index > 0 ? "border-t border-line pt-3" : ""}`}
      >
        <span className="shrink-0 text-xs font-medium text-muted sm:w-28">
          {date ? formatDate(date) : "No date"}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <LogTagBadges tags={tags} />
          <CollapsibleEntry>{renderMarkdown(entry.body, context).content}</CollapsibleEntry>
        </div>
      </div>
    ))}
    <Link prefetch={false} href={href} className="text-sm font-medium">
      View the full log ({entries.length} {entries.length === 1 ? "entry" : "entries"})
    </Link>
  </div>
);
