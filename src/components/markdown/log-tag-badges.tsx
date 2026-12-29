/**
 * @file The small labels on a log entry that say what it records.
 */

import type { ReactElement } from "react";

import type { LogEntryTags, LogTag } from "@/lib/markdown/log-tags";

/** The colour of each tag's dot. Every class is written out in full, because Tailwind only creates the classes it finds in the source. */
const TAG_COLOURS: Readonly<Record<LogTag, string>> = {
  decision: "bg-info",
  release: "bg-ok",
  merged: "bg-accent",
};

/** What each tag is called. */
const TAG_LABELS: Readonly<Record<LogTag, string>> = {
  decision: "Decision",
  release: "Release",
  merged: "Merged",
};

/**
 * Renders the labels of an entry.
 * @param props - The component's props.
 * @param props.tags - The entry's tags and the version of a release.
 * @returns The labels, or nothing for an entry with no tag.
 * @example
 * <LogTagBadges tags={{ tags: ["release"], version: "v1.2.0" }} />
 */
export const LogTagBadges = ({ tags }: { tags: LogEntryTags }): ReactElement | null =>
  tags.tags.length === 0 ? null : (
    <div
      role="group"
      className="flex flex-wrap gap-x-3 gap-y-1"
      aria-label="What this entry records"
    >
      {tags.tags.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1.5 text-xs text-muted">
          <span
            aria-hidden="true"
            className={`size-1.5 shrink-0 rounded-full ${TAG_COLOURS[tag]}`}
          />
          {tag === "release" && tags.version
            ? `${TAG_LABELS[tag]} ${tags.version}`
            : TAG_LABELS[tag]}
        </span>
      ))}
    </div>
  );
