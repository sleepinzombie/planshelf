/**
 * @file A document's log as a timeline: a rail down the page with a dot for each day, and under it the
 * day's entries as cards. A release is picked out in green. Entry text goes through the Markdown
 * pipeline, so nothing that comes from the file is ever markup of its own.
 */

import type { ReactElement } from "react";

import { CollapsibleEntry } from "@/components/markdown/collapsible-entry";
import { LogTagBadges } from "@/components/markdown/log-tag-badges";
import { renderMarkdown } from "@/components/markdown/markdown";
import { formatDate } from "@/lib/format/date";
import type { RepoContext } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";
import { groupLog, type LogGroup } from "@/lib/markdown/log-groups";

/**
 * Renders one day of the log.
 * @param props - The component's props.
 * @param props.group - The day and its entries.
 * @param props.context - The repository the document is in.
 * @returns The day's heading and entries.
 */
const LogDay = ({ group, context }: { group: LogGroup; context: RepoContext }): ReactElement => {
  const released = group.items.some((item) => item.tags.version !== null);
  const count = group.items.length;
  return (
    <li className="relative flex flex-col gap-3">
      <span
        aria-hidden
        className={`absolute top-1.5 -left-[30.5px] size-3 rounded-full border-2 ${
          released ? "border-ok bg-ok" : "border-accent bg-surface"
        }`}
      />
      <h2 className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
        {group.date ? (
          <time dateTime={group.date}>{formatDate(group.date)}</time>
        ) : (
          <span>No date</span>
        )}
        <span className="text-xs font-normal text-muted">
          {count} {count === 1 ? "entry" : "entries"}
        </span>
      </h2>
      <ol className="flex flex-col gap-3">
        {group.items.map(({ entry, tags }, index) => (
          <li
            key={index}
            className={`flex flex-col gap-2 rounded-2xl border px-5 py-3.5 text-[0.96875rem] shadow-card ${
              tags.version !== null ? "border-ok/40 bg-ok/5" : "border-line bg-card"
            }`}
          >
            <LogTagBadges tags={tags} />
            <CollapsibleEntry>{renderMarkdown(entry.body, context).content}</CollapsibleEntry>
          </li>
        ))}
      </ol>
    </li>
  );
};

/**
 * Renders the timeline.
 * @param props - The component's props.
 * @param props.entries - The log's entries, in file order.
 * @param props.context - The repository the document is in, which the links and images in the
 * entries are pointed at.
 * @returns The timeline, newest day first.
 * @example
 * <LogTimeline entries={entries} context={context} />
 */
export const LogTimeline = ({
  entries,
  context,
}: {
  entries: readonly LogEntry[];
  context: RepoContext;
}): ReactElement => (
  <ol className="relative ml-2 flex flex-col gap-8 border-l border-line pl-6">
    {groupLog(entries).map((group) => (
      <LogDay key={group.date ?? "undated"} group={group} context={context} />
    ))}
  </ol>
);
