/**
 * @file The newest entry of a document's log, in its side panel, so where the work stands is in view
 * without scrolling to the log. Entry text goes through the Markdown pipeline, so nothing that comes
 * from the file is ever markup of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CollapsibleEntry } from "@/components/markdown/collapsible-entry";
import { LogTagBadges } from "@/components/markdown/log-tag-badges";
import { renderMarkdown } from "@/components/markdown/markdown";
import { formatDate } from "@/lib/format/date";
import type { RepoContext } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";
import { latestOf } from "@/lib/markdown/log-groups";

import { PANEL_HEADING } from "./side-panel";

/**
 * Renders the entry.
 * @param props - The component's props.
 * @param props.entries - The log's entries, in file order.
 * @param props.href - Where the whole log is.
 * @param props.context - The repository the document is in, which the links and images in the entry
 * are pointed at.
 * @returns The entry with a link to the log, or nothing for an empty log.
 * @example
 * <NewestEntry entries={entries} href="/log/plans/example/a.md" context={context} />
 */
export const NewestEntry = ({
  entries,
  href,
  context,
}: {
  entries: readonly LogEntry[];
  href: string;
  context: RepoContext;
}): ReactElement | null => {
  const [newest] = latestOf(entries, 1);
  return newest === undefined ? null : (
    <section aria-labelledby="newest-entry" className="flex flex-col gap-1.5">
      <h2 id="newest-entry" className={`${PANEL_HEADING} flex justify-between`}>
        Latest log entry
        <Link prefetch={false} href={href} className="text-accent hover:underline">
          All {entries.length}
          <span className="sr-only"> log entries</span>
        </Link>
      </h2>
      <div className="flex flex-wrap gap-x-3 text-xs text-muted">
        {newest.date && <time dateTime={newest.date}>{formatDate(newest.date)}</time>}
        <LogTagBadges tags={newest.tags} />
      </div>
      <CollapsibleEntry>{renderMarkdown(newest.entry.body, context).content}</CollapsibleEntry>
    </section>
  );
};
