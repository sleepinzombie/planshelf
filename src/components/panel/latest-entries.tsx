/**
 * @file The newest entries of a document's log, in the panel beside it or beside the list, so where the
 * work stands is in view without scrolling to the log. Entry text goes through the Markdown pipeline, so nothing that comes
 * from the file is ever markup of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CollapsibleEntry } from "@/components/markdown/collapsible-entry";
import { LogTagBadges } from "@/components/markdown/log-tag-badges";
import { renderMarkdown } from "@/components/markdown/markdown";
import { PANEL_HEADING } from "@/components/ui/styles";
import { formatDate } from "@/lib/format/date";
import type { RepoContext } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";
import { latestOf } from "@/lib/markdown/log-groups";

/**
 * Renders the entries, the newest first.
 * @param props - The component's props.
 * @param props.entries - The log's entries, in file order.
 * @param props.count - How many to show.
 * @param props.href - Where the whole log is.
 * @param props.context - The repository the document is in, which the links and images in the
 * entries are pointed at.
 * @returns The entries with a link to the log, or nothing for an empty log.
 * @example
 * <LatestEntries entries={entries} count={1} href="/log/plans/example/a.md" context={context} />
 */
export const LatestEntries = ({
  entries,
  count,
  href,
  context,
}: {
  entries: readonly LogEntry[];
  count: number;
  href: string;
  context: RepoContext;
}): ReactElement | null => {
  const latest = latestOf(entries, count);
  return latest.length === 0 ? null : (
    <section aria-labelledby="latest-entries" className="flex flex-col gap-3">
      <h2 id="latest-entries" className={`${PANEL_HEADING} flex justify-between`}>
        Latest log {latest.length === 1 ? "entry" : "entries"}
        <Link prefetch={false} href={href} className="text-accent hover:underline">
          All {entries.length}
          <span className="sr-only"> log entries</span>
        </Link>
      </h2>
      {latest.map(({ entry, tags, date }, index) => (
        <div key={index} className="flex flex-col gap-1.5">
          <div className="flex flex-wrap gap-x-3 text-xs text-muted">
            {date && <time dateTime={date}>{formatDate(date)}</time>}
            <LogTagBadges tags={tags} />
          </div>
          <CollapsibleEntry>{renderMarkdown(entry.body, context).content}</CollapsibleEntry>
        </div>
      ))}
    </section>
  );
};
