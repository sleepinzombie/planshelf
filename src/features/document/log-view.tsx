/**
 * @file A document's log page: the header with its tabs and the log as a timeline.
 */

import type { ReactElement } from "react";

import type { Entry } from "@/lib/catalog/entries";
import type { RepoContext } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";

import { BackToTop } from "./back-to-top";
import { DocumentHeader } from "./document-header";
import { LogTimeline } from "./log-timeline";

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
    <LogTimeline entries={entries} context={context} />
  </article>
);
