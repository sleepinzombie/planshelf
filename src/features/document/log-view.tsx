/**
 * @file A document's log page: the header with its tabs, and the log's entries, each rendered through
 * the Markdown pipeline so nothing that comes from the file is ever markup of its own.
 */

import type { ReactElement } from "react";

import { renderMarkdown } from "@/components/markdown/markdown";
import type { Entry } from "@/lib/catalog/entries";
import type { RepoContext } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";

import { BackToTop } from "./back-to-top";
import { DocumentHeader } from "./document-header";

/**
 * Renders the log page.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The document's entry, for the header.
 * @param props.path - The file's path from the repository root.
 * @param props.titles - The title of every entry, by path.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.context - The repository the document is in, which its links and images are
 * pointed at.
 * @param props.historyHref - Where the file's history is.
 * @param props.entries - The log's entries.
 * @returns The page's content.
 * @example
 * <LogView title={t} entry={entry} path={p} titles={titles} githubUrl={url} context={c} entries={entries} />
 */
export const LogView = ({
  title,
  entry,
  path,
  titles,
  githubUrl,
  context,
  historyHref,
  entries,
}: {
  title: string;
  entry: Entry | null;
  path: string;
  titles: ReadonlyMap<string, string>;
  githubUrl: string;
  context: RepoContext;
  historyHref: string;
  entries: readonly LogEntry[];
}): ReactElement => (
  <article className="flex flex-col gap-8">
    <BackToTop />
    <DocumentHeader
      title={title}
      entry={entry}
      path={path}
      titles={titles}
      githubUrl={githubUrl}
      historyHref={historyHref}
      log="current"
      readingCurrent={false}
    />
    <ol className="flex flex-col gap-4">
      {entries.map((logEntry, index) => (
        <li key={index} className="flex flex-col gap-1 border-b border-line pb-4 last:border-b-0">
          {logEntry.date && (
            <time dateTime={logEntry.date} className="text-sm font-medium text-muted">
              {logEntry.date}
            </time>
          )}
          <div className="min-w-0">{renderMarkdown(logEntry.body, context).content}</div>
        </li>
      ))}
    </ol>
  </article>
);
