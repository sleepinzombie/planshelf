/**
 * @file A document's log page: the header with its tabs and the log as a timeline.
 */

import type { ReactElement } from "react";

import type { Entry } from "@/lib/catalog/entries";
import type { RepoContext } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";

import { BackToTop } from "./back-to-top";
import { DocumentHeader } from "@/components/document/document-header";
import { DocumentTabs } from "./document-tabs";
import { LogTimeline } from "./log-timeline";

/**
 * Renders the log page.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The document's entry, for the header.
 * @param props.path - The file's path from the repository root.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.context - The repository the document is in, which its links and images are
 * pointed at.
 * @param props.entries - The log's entries.
 * @returns The page's content.
 * @example
 * <LogView title={t} entry={entry} path={p} githubUrl={url} context={c} entries={entries} />
 */
export const LogView = ({
  title,
  entry,
  path,
  githubUrl,
  context,
  entries,
}: {
  title: string;
  entry: Entry | null;
  path: string;
  githubUrl: string;
  context: RepoContext;
  entries: readonly LogEntry[];
}): ReactElement => (
  <>
    <DocumentTabs path={path} githubUrl={githubUrl} current="log" log editable />
    <BackToTop />
    <article className="flex flex-col gap-8">
      <DocumentHeader title={title} entry={entry} />
      <LogTimeline entries={entries} context={context} />
    </article>
  </>
);
