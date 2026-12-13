/**
 * @file The top of a document: its title, its status and where it belongs, the tabs that lead to
 * its other pages, and a card with the rest of what the front matter says. Everything that comes
 * from the file is shown as text, never as markup of its own.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { entryLabel, type Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { formatDate } from "@/lib/format/date";
import { viewHref } from "@/lib/navigation/hrefs";

import { TITLE_ID } from "./back-to-top";
import { StatusBadge } from "@/components/ui/status-badge";

const TAB = "border-b-2 px-3 py-2.5 text-sm transition-colors sm:py-2";
const TAB_IDLE = `${TAB} border-transparent text-muted hover:text-foreground`;
const TAB_CURRENT = `${TAB} border-accent font-medium text-foreground`;

/**
 * A path from the front matter: a link when the repository has an entry there, plain text when it
 * has not, so a reference to a file that moved shows up as text instead of a dead link.
 * @param props - The component's props.
 * @param props.path - The path as written in the file.
 * @param props.titles - The title of every entry, by path.
 * @returns The link or the text.
 */
const Reference = ({
  path,
  titles,
}: {
  path: string;
  titles: ReadonlyMap<string, string>;
}): ReactElement => {
  const title = titles.get(path);
  return title === undefined ? (
    <span>{path}</span>
  ) : (
    <Link prefetch={false} href={viewHref(path)} className="text-accent hover:underline">
      {title}
    </Link>
  );
};

/**
 * One label and value in the details card.
 * @param props - The component's props.
 * @param props.label - What the value is.
 * @param props.children - The value.
 * @returns The pair.
 */
const Detail = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): ReactElement => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-xs font-medium tracking-wider text-muted uppercase">{label}</dt>
    <dd className="min-w-0 break-words">{children}</dd>
  </div>
);

/**
 * Renders the top of a document.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The entry's fields. Null for the README, which has none.
 * @param props.path - The file's path from the repository root.
 * @param props.titles - The title of every entry, by path.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.historyHref - Where the file's history is, if it has a page.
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
  readingCurrent,
}: {
  title: string;
  entry: Entry | null;
  path: string;
  titles: ReadonlyMap<string, string>;
  githubUrl: string;
  historyHref?: string;
  readingCurrent: boolean;
}): ReactElement => {
  const hasDetails =
    entry !== null &&
    Boolean(
      entry.created ||
      entry.updated ||
      entry.repos.length > 0 ||
      entry.supersedes ||
      entry.related.length > 0,
    );
  return (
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

      <nav aria-label="This document" className="flex gap-1 border-b border-line">
        {readingCurrent && (
          <span aria-current="page" className={TAB_CURRENT}>
            Read
          </span>
        )}
        {historyHref && (
          <Link prefetch={false} href={historyHref} className={TAB_IDLE}>
            History
          </Link>
        )}
        <a href={githubUrl} target="_blank" rel="noopener noreferrer nofollow" className={TAB_IDLE}>
          View on GitHub
        </a>
      </nav>

      {hasDetails && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-line bg-surface p-4 text-sm sm:grid-cols-3">
          {entry.created && <Detail label="Started">{formatDate(entry.created)}</Detail>}
          {entry.updated && <Detail label="Updated">{formatDate(entry.updated)}</Detail>}
          {entry.repos.length > 0 && <Detail label="Repos">{entry.repos.join(", ")}</Detail>}
          {entry.supersedes && (
            <Detail label="Replaces">
              <Reference path={entry.supersedes} titles={titles} />
            </Detail>
          )}
          {entry.related.length > 0 && (
            <Detail label="Related">
              <span className="flex flex-wrap gap-x-3">
                {entry.related.map((related) => (
                  <Reference key={related} path={related} titles={titles} />
                ))}
              </span>
            </Detail>
          )}
        </dl>
      )}
    </header>
  );
};
