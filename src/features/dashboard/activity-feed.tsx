/**
 * @file The dashboard's feed of recent activity: the newest log entries across all plans and docs,
 * each with the document it came from. Entry text goes through the Markdown pipeline, so nothing
 * that comes from a file is ever markup of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CollapsibleEntry } from "@/components/markdown/collapsible-entry";
import { LogTagBadges } from "@/components/markdown/log-tag-badges";
import { renderMarkdown } from "@/components/markdown/markdown";
import { CARD } from "@/components/ui/styles";
import { formatDate } from "@/lib/format/date";
import { viewHref } from "@/lib/navigation/hrefs";

import type { ActivityEntry } from "./load-activity";

/**
 * Renders the feed, or nothing when no log has a dated entry.
 * @param props - The component's props.
 * @param props.activity - The newest entries first.
 * @returns The feed.
 * @example
 * <ActivityFeed activity={await loadActivity(catalog, snapshot)} />
 */
export const ActivityFeed = ({
  activity,
}: {
  activity: readonly ActivityEntry[];
}): ReactElement | null =>
  activity.length === 0 ? null : (
    <section aria-labelledby="activity" className={`${CARD} flex flex-col gap-2 p-5`}>
      <h2 id="activity" className="text-lg font-semibold tracking-tight">
        Recent activity
      </h2>
      <div className="flex flex-col divide-y divide-line text-sm">
        {activity.map(({ date, body, tags, entry, context }, index) => (
          <div
            key={`${entry.path}-${index}`}
            className="flex flex-col gap-1 py-3.5 sm:flex-row sm:gap-6"
          >
            <time
              dateTime={date}
              className="shrink-0 text-xs/5 text-muted tabular-nums sm:w-[7.5rem]"
            >
              {formatDate(date)}
            </time>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="min-w-0 break-words">
                  <Link
                    prefetch={false}
                    href={viewHref(entry.path)}
                    className="font-medium hover:underline"
                  >
                    {entry.title}
                  </Link>
                  <span className="text-muted"> in {entry.project}</span>
                </p>
                <LogTagBadges tags={tags} />
              </div>
              <CollapsibleEntry>{renderMarkdown(body, context).content}</CollapsibleEntry>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
