/**
 * @file The tabs under a document's title that lead to its other pages: reading it, its log, what
 * changed in it, its history, and the file on GitHub.
 */

import Link from "next/link";
import type { ReactElement } from "react";

const TAB = "border-b-2 px-3 py-2.5 text-sm transition-colors sm:py-2";
const TAB_IDLE = `${TAB} border-transparent text-muted hover:text-foreground`;
const TAB_CURRENT = `${TAB} border-accent font-medium text-foreground`;

/**
 * Renders the tabs.
 * @param props - The component's props.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.readHref - Where the current version is read, shown as the Read tab when the page is
 * not the one that reads it.
 * @param props.logHref - Where the document's log is, if it has one to show.
 * @param props.logCurrent - Whether the page is the log, which is then the current tab.
 * @param props.historyHref - Where the file's history is, if it has a page.
 * @param props.changesHref - Where the page that lists what changed in the file is, if it has one.
 * @param props.editHref - Where the entry is edited, if it can be.
 * @param props.readingCurrent - Whether the page shows the current version, which is what the Read
 * tab stands for. An earlier version has a note above it and no such tab.
 * @returns The tabs.
 * @example
 * <DocumentTabs githubUrl={url} historyHref="/history/README.md" changesHref="/changes/README.md" readingCurrent />
 */
export const DocumentTabs = ({
  githubUrl,
  readHref,
  logHref,
  logCurrent,
  historyHref,
  changesHref,
  editHref,
  readingCurrent,
}: {
  githubUrl: string;
  readHref?: string;
  logHref?: string;
  logCurrent?: boolean;
  historyHref?: string;
  changesHref?: string;
  editHref?: string;
  readingCurrent: boolean;
}): ReactElement => (
  <nav aria-label="This document" className="flex gap-1 border-b border-line">
    {readingCurrent ? (
      <span aria-current="page" className={TAB_CURRENT}>
        Read
      </span>
    ) : (
      readHref && (
        <Link prefetch={false} href={readHref} className={TAB_IDLE}>
          Read
        </Link>
      )
    )}
    {logHref &&
      (logCurrent ? (
        <span aria-current="page" className={TAB_CURRENT}>
          Log
        </span>
      ) : (
        <Link prefetch={false} href={logHref} className={TAB_IDLE}>
          Log
        </Link>
      ))}
    {changesHref && (
      <Link prefetch={false} href={changesHref} className={TAB_IDLE}>
        Changes
      </Link>
    )}
    {historyHref && (
      <Link prefetch={false} href={historyHref} className={TAB_IDLE}>
        History
      </Link>
    )}
    {editHref && (
      <Link prefetch={false} href={editHref} className={TAB_IDLE}>
        Edit
      </Link>
    )}
    <a href={githubUrl} target="_blank" rel="noopener noreferrer nofollow" className={TAB_IDLE}>
      View on GitHub
    </a>
  </nav>
);
