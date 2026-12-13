/**
 * @file The card under a document's tabs with the rest of what its front matter says: when it was
 * started and updated, which repositories it touches, and what it replaces and relates to.
 * Everything that comes from the file is shown as text, never as markup of its own.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import type { Entry } from "@/lib/catalog/entries";
import { formatDate } from "@/lib/format/date";
import { viewHref } from "@/lib/navigation/hrefs";

/**
 * Whether the front matter has anything for the card to show.
 * @param entry - The entry's fields.
 * @returns Whether the card would have at least one detail.
 * @example
 * hasDetails(entry);
 */
export const hasDetails = (entry: Entry): boolean =>
  Boolean(
    entry.created ||
    entry.updated ||
    entry.repos.length > 0 ||
    entry.supersedes ||
    entry.related.length > 0,
  );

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
const Detail = ({ label, children }: { label: string; children: ReactNode }): ReactElement => (
  <div className="flex min-w-0 flex-col gap-0.5">
    <dt className="text-xs font-medium tracking-wider text-muted uppercase">{label}</dt>
    <dd className="min-w-0 break-words">{children}</dd>
  </div>
);

/**
 * Renders the card.
 * @param props - The component's props.
 * @param props.entry - The entry's fields.
 * @param props.titles - The title of every entry, by path.
 * @returns The card.
 * @example
 * {hasDetails(entry) && <FrontMatterCard entry={entry} titles={titles} />}
 */
export const FrontMatterCard = ({
  entry,
  titles,
}: {
  entry: Entry;
  titles: ReadonlyMap<string, string>;
}): ReactElement => (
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
);
