/**
 * @file One document: a header with what the front matter says, a table of contents, and the
 * rendered body. Everything that comes from the file is rendered as text or through the Markdown
 * pipeline, never as markup of its own.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import type { RepoContext } from "@/lib/markdown/context";
import { renderMarkdown } from "@/lib/markdown/render";
import type { Heading } from "@/lib/markdown/toc";
import type { Entry } from "@/lib/plans/entries";
import { hasKnownStatus } from "@/lib/plans/filters";
import { viewHref } from "@/lib/plans/routes";

import { StatusBadge } from "./status-badge";

/** The deepest heading level the table of contents lists. Deeper ones are rarely what you jump to. */
const MAX_TOC_LEVEL = 4;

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
    <Link prefetch={false} href={viewHref(path)} className="underline-offset-2 hover:underline">
      {title}
    </Link>
  );
};

/**
 * The table of contents.
 * @param props - The component's props.
 * @param props.headings - The document's headings.
 * @returns The list of links, or nothing when there are none to show.
 */
const TableOfContents = ({ headings }: { headings: readonly Heading[] }): ReactElement | null => {
  const shown = headings.filter((heading) => heading.level > 1 && heading.level <= MAX_TOC_LEVEL);
  if (shown.length === 0) {
    return null;
  }
  const top = Math.min(...shown.map((heading) => heading.level));
  return (
    <nav
      aria-label="On this page"
      className="text-sm lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto"
    >
      <h2 className="mb-2 font-semibold">On this page</h2>
      <ul className="space-y-1">
        {shown.map((heading) => (
          <li
            key={heading.id}
            className={heading.level - top >= 2 ? "pl-6" : heading.level - top === 1 ? "pl-3" : ""}
          >
            <a href={`#${heading.id}`} className="text-zinc-600 hover:underline dark:text-zinc-400">
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

/**
 * Renders a document.
 * @param props - The component's props.
 * @param props.title - What to call the document.
 * @param props.entry - The entry's fields. Null for the README, which has none.
 * @param props.text - The whole file, front matter included.
 * @param props.titles - The title of every entry, by path.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.context - The repository the document is in, which its links and images are
 * pointed at.
 * @param props.historyHref - Where the file's history is, if it has a page.
 * @param props.banner - Something to show above the document, such as a note that it is an old
 * version.
 * @returns The document.
 * @example
 * <DocumentView title={t} entry={entry} text={text} titles={titles} githubUrl={url} context={c} />
 */
export const DocumentView = ({
  title,
  entry,
  text,
  titles,
  githubUrl,
  context,
  historyHref,
  banner,
}: {
  title: string;
  entry: Entry | null;
  text: string;
  titles: ReadonlyMap<string, string>;
  githubUrl: string;
  context: RepoContext;
  historyHref?: string;
  banner?: ReactNode;
}): ReactElement => {
  const { content, headings } = renderMarkdown(text, context);
  return (
    <article className="flex flex-col gap-8">
      {banner}
      <header className="flex flex-col gap-3 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {entry && (
          <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <div className="flex items-center gap-2">
              <dt className="sr-only">Status</dt>
              <dd>
                <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
              </dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-zinc-600 dark:text-zinc-400">
                {entry.type === "plan" ? "Plan" : "Doc"}
              </dt>
              <dd>{entry.type === "doc" && entry.kind ? entry.kind : entry.project}</dd>
            </div>
            {entry.created && (
              <div className="flex gap-1">
                <dt className="text-zinc-600 dark:text-zinc-400">Started</dt>
                <dd>{entry.created}</dd>
              </div>
            )}
            {entry.updated && (
              <div className="flex gap-1">
                <dt className="text-zinc-600 dark:text-zinc-400">Updated</dt>
                <dd>{entry.updated}</dd>
              </div>
            )}
            {entry.repos.length > 0 && (
              <div className="flex gap-1">
                <dt className="text-zinc-600 dark:text-zinc-400">Repos</dt>
                <dd>{entry.repos.join(", ")}</dd>
              </div>
            )}
            {entry.supersedes && (
              <div className="flex gap-1">
                <dt className="text-zinc-600 dark:text-zinc-400">Replaces</dt>
                <dd>
                  <Reference path={entry.supersedes} titles={titles} />
                </dd>
              </div>
            )}
            {entry.related.length > 0 && (
              <div className="flex gap-1">
                <dt className="text-zinc-600 dark:text-zinc-400">Related</dt>
                <dd className="flex flex-wrap gap-x-3">
                  {entry.related.map((path) => (
                    <Reference key={path} path={path} titles={titles} />
                  ))}
                </dd>
              </div>
            )}
          </dl>
        )}
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {historyHref && (
            <Link
              prefetch={false}
              href={historyHref}
              className="text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400"
            >
              History
            </Link>
          )}
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400"
          >
            View on GitHub
          </a>
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0">{content}</div>
        <div className="order-first lg:order-none">
          <TableOfContents headings={headings} />
        </div>
      </div>
    </article>
  );
};
