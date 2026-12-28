/**
 * @file One document: a header with what the front matter says, a digest, a table of contents, and
 * the rendered body. Everything that comes from the file is rendered as text or through the Markdown
 * pipeline, never as markup of its own.
 */

import type { ReactElement, ReactNode } from "react";

import type { RepoContext } from "@/lib/markdown/context";
import { renderMarkdown } from "@/components/markdown/markdown";
import type { Entry } from "@/lib/catalog/entries";
import { datedLogOf } from "@/lib/markdown/dated-log";
import type { ReferenceLookup } from "@/lib/github/reference-lookup";
import { rowsOf } from "@/lib/markdown/reference-rows";
import { editHref, logHref } from "@/lib/navigation/hrefs";

import { BackToTop } from "./back-to-top";
import { LatestLog } from "./latest-log";
import { DocumentDigest } from "./document-digest";
import { DocumentHeader } from "./document-header";
import { ReferencedLinks } from "./referenced-links";
import { SummarisePanel } from "./summarise/summarise-panel";
import { TableOfContents } from "./table-of-contents";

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
 * @param props.historyHref - Where the file's history is, if it has a page.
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
  historyHref,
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
  historyHref?: string;
  banner?: ReactNode;
  lookup?: ReferenceLookup;
}): ReactElement => {
  // The current version of a plan or doc shows its latest entries and a link in place of the log.
  const log = banner === undefined && entry ? datedLogOf(text) : null;
  const { content, headings, digest, references } = renderMarkdown(
    text,
    context,
    log ? <LatestLog entries={log} href={logHref(path)} context={context} /> : undefined,
    title,
  );
  const rows = rowsOf(references, log, context.repos);
  // The request starts here, before the body is rendered, and the card streams its answer in later.
  const details = rows.length > 0 ? lookup?.(rows.map((row) => row.reference)) : undefined;
  return (
    <article className="flex flex-col gap-8">
      <BackToTop />
      {banner}
      <DocumentHeader
        title={title}
        entry={entry}
        path={path}
        titles={titles}
        githubUrl={githubUrl}
        historyHref={historyHref}
        editHref={banner === undefined && entry ? editHref(path) : undefined}
        log={log ? "available" : undefined}
        readingCurrent={banner === undefined}
      />
      <DocumentDigest digest={digest} summary={entry?.summary} />
      <ReferencedLinks rows={rows} details={details} />
      <SummarisePanel />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="min-w-0" data-document-body>
          {content}
        </div>
        <div className="order-first lg:order-none">
          <TableOfContents headings={headings} />
        </div>
      </div>
    </article>
  );
};
