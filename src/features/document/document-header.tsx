/**
 * @file The top of a document: its title, its status and where it belongs, the tabs that lead to
 * its other pages, and a card with the rest of what the front matter says. Everything that comes
 * from the file is shown as text, never as markup of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { entryLabel, type Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { changesHref, logHref, viewHref } from "@/lib/navigation/hrefs";
import { StatusBadge } from "@/components/ui/status-badge";

import { TITLE_ID } from "./back-to-top";
import { DocumentTabs } from "./document-tabs";
import { FrontMatterCard, hasDetails } from "./front-matter-card";

/**
 * Renders the top of a document.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The entry's fields. Null for the README, which has none.
 * @param props.path - The file's path from the repository root.
 * @param props.titles - The title of every entry, by path.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.historyHref - Where the file's history is, if it has a page.
 * @param props.editHref - Where the entry is edited. Left out when it cannot be edited here.
 * @param props.log - Whether the document has a log to show: `available` adds a Log tab that leads to
 * it, and `current` is for the log page itself, where Log is the current tab.
 * @param props.readingCurrent - Whether the page shows the current version, which is what the Read
 * tab stands for. An earlier version has a note above it and no such tab.
 * @returns The header.
 * @example
 * <DocumentHeader title={t} entry={entry} path={path} titles={titles} githubUrl={url} readingCurrent />
 */
export const DocumentHeader = ({
  title,
  entry,
  path,
  titles,
  githubUrl,
  historyHref,
  editHref,
  log,
  readingCurrent,
}: {
  title: string;
  entry: Entry | null;
  path: string;
  titles: ReadonlyMap<string, string>;
  githubUrl: string;
  historyHref?: string;
  editHref?: string;
  log?: "available" | "current";
  readingCurrent: boolean;
}): ReactElement => (
  <header className="flex flex-col gap-4">
    <div className="flex flex-col gap-3">
      <h1
        id={TITLE_ID}
        tabIndex={-1}
        className="text-3xl font-semibold tracking-tight text-balance outline-none"
      >
        {title}
      </h1>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
        {entry && <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />}
        {entry && (
          <span>
            {entryLabel(entry)} in{" "}
            <Link
              prefetch={false}
              href={`/entries?project=${encodeURIComponent(entry.project)}`}
              className="text-foreground hover:underline"
            >
              {entry.project}
            </Link>
            {entry.type === "doc" && entry.kind ? ` · ${entry.kind}` : ""}
          </span>
        )}
        <code className="max-w-full truncate">{path}</code>
      </div>
    </div>

    <DocumentTabs
      githubUrl={githubUrl}
      readHref={log === "current" ? viewHref(path) : undefined}
      logHref={log ? logHref(path) : undefined}
      logCurrent={log === "current"}
      historyHref={historyHref}
      changesHref={historyHref ? changesHref(path) : undefined}
      editHref={editHref}
      readingCurrent={readingCurrent}
    />

    {entry && hasDetails(entry) && <FrontMatterCard entry={entry} titles={titles} />}
  </header>
);
