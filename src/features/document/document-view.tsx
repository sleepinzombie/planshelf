/**
 * @file One document: its title and its text, and beside them a panel with what the front matter says, a
 * digest, the table of contents, what it mentions and its newest log entry. Everything that comes from the file is rendered as text or through the Markdown
 * pipeline, never as markup of its own.
 */

import type { ReactElement, ReactNode } from "react";

import { renderMarkdown } from "@/components/markdown/markdown";
import { DocumentHeader } from "@/components/document/document-header";
import { DocumentDetails } from "@/components/panel/document-details";
import { LatestEntries } from "@/components/panel/latest-entries";
import type { RepoContext } from "@/lib/markdown/context";
import type { Entry } from "@/lib/catalog/entries";
import { datedLogOf } from "@/lib/markdown/dated-log";
import type { ReferenceLookup } from "@/lib/github/reference-lookup";
import { rowsOf } from "@/lib/markdown/reference-rows";
import { logHref } from "@/lib/navigation/hrefs";

import { BackToTop } from "./back-to-top";
import { LatestLog } from "./latest-log";
import { DocumentDigest } from "./document-digest";
import { DocumentTabs } from "./document-tabs";
import { ReferencedLinks } from "./referenced-links";
import { SidePanel } from "./side-panel";
import { SummarisePanel } from "./summarise/summarise-panel";
import { TableOfContents } from "./table-of-contents";

/**
 * The page's two columns on a wide screen: the title across both, and under it the sheet with the text
 * and the panel beside it. The page is at least as tall as the window so the line that resizes the
 * panel does not stop early beside a short document.
 */
const READER =
  "flex flex-col gap-6 xl:grid xl:min-h-[calc(100vh-8rem)] xl:grid-cols-[minmax(0,1fr)_auto] xl:grid-rows-[auto_1fr] xl:gap-x-5";

/**
 * The solid surface the text is read on, so the colour behind the page never sits under it. Its padding
 * and corners are the side panel's, so the first line of each is level.
 */
const SHEET =
  "min-w-0 rounded-2xl border border-line bg-surface p-5 shadow-card sm:px-6 xl:col-start-1 xl:row-start-2";

/**
 * Renders a document.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The entry's fields. Null for the README, which has none.
 * @param props.path - The file's path from the repository root.
 * @param props.text - The whole file, front matter included.
 * @param props.titles - The title of every entry, by path.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.context - The repository the document is in, which its links and images are
 * pointed at.
 * @param props.banner - Something to show above the document, such as a note that it is an old
 * version.
 * @param props.lookup - Asks GitHub for the title and state of the pull requests and issues the
 * document mentions. Missing when the viewer has not turned that on.
 * @returns The document.
 * @example
 * <DocumentView title={t} entry={entry} path={p} text={text} titles={titles} githubUrl={url} context={c} />
 */
export const DocumentView = ({
  title,
  entry,
  path,
  text,
  titles,
  githubUrl,
  context,
  banner,
  lookup,
}: {
  title: string;
  entry: Entry | null;
  path: string;
  text: string;
  titles: ReadonlyMap<string, string>;
  githubUrl: string;
  context: RepoContext;
  banner?: ReactNode;
  lookup?: ReferenceLookup;
}): ReactElement => {
  // The current version of a plan or doc shows its latest entries and a link in place of the log.
  const isCurrent = banner === undefined;
  const log = isCurrent && entry ? datedLogOf(text) : null;
  const { content, headings, digest, references } = renderMarkdown(
    text,
    context,
    log ? <LatestLog entries={log} href={logHref(path)} context={context} /> : undefined,
    title,
  );
  const rows = rowsOf(references, log, context.repos);
  // The request starts here, before the body is rendered, and the list streams its answer in later.
  const details = rows.length > 0 ? lookup?.(rows.map((row) => row.reference)) : undefined;
  return (
    <>
      <DocumentTabs
        path={path}
        githubUrl={githubUrl}
        current={isCurrent ? "read" : undefined}
        log={log !== null}
        editable={isCurrent && entry !== null}
      />
      <BackToTop />
      <article className={READER}>
        <div className="flex min-w-0 flex-col gap-6 xl:relative xl:z-20 xl:col-span-2 xl:col-start-1 xl:row-start-1">
          {banner}
          <DocumentHeader title={title} entry={entry} />
        </div>
        <SidePanel>
          <DocumentDetails entry={entry} path={path} titles={titles} />
          <DocumentDigest digest={digest} summary={entry?.summary} />
          <TableOfContents headings={headings} />
          <ReferencedLinks rows={rows} details={details} />
          {log && <LatestEntries entries={log} count={1} href={logHref(path)} context={context} />}
          <SummarisePanel />
        </SidePanel>
        <div className={SHEET} data-document-body>
          {content}
        </div>
      </article>
    </>
  );
};
