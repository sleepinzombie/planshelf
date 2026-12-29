/**
 * @file The rows in the panel beside a document, or beside the list, that say what its front matter does: its
 * status, where it belongs, when it was started and updated, which repositories it touches and what
 * it replaces and relates to, and then where the file is. Everything that comes from the file is
 * shown as text, never as markup of its own.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { StatusBadge } from "@/components/ui/status-badge";
import { entryLabel, type Entry } from "@/lib/catalog/entries";
import { hasKnownStatus } from "@/lib/catalog/statuses";
import { formatDate } from "@/lib/format/date";
import { listHref, viewHref } from "@/lib/navigation/hrefs";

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
 * One label and its value.
 * @param props - The component's props.
 * @param props.label - What the value is.
 * @param props.children - The value.
 * @returns The pair.
 */
const Detail = ({ label, children }: { label: string; children: ReactNode }): ReactElement => (
  <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-2">
    <dt className="text-muted">{label}</dt>
    <dd className="flex min-w-0 flex-col items-start break-words [&>*]:max-w-full">{children}</dd>
  </div>
);

/**
 * Renders the rows. A row whose field the file does not have is left out.
 * @param props - The component's props.
 * @param props.entry - The entry's fields. Null for the README, which has none.
 * @param props.path - The file's path from the repository root.
 * @param props.titles - The title of every entry, by path.
 * @returns The rows.
 * @example
 * <DocumentDetails entry={entry} path={path} titles={titles} />
 */
export const DocumentDetails = ({
  entry,
  path,
  titles,
}: {
  entry: Entry | null;
  path: string;
  titles: ReadonlyMap<string, string>;
}): ReactElement => (
  <dl className="flex flex-col gap-2.5">
    {entry && (
      <>
        <Detail label="Status">
          <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
        </Detail>
        <Detail label="Type">
          {entryLabel(entry)}
          {entry.type === "doc" && entry.kind ? `, ${entry.kind}` : ""}
        </Detail>
        <Detail label="Project">
          <Link
            prefetch={false}
            href={listHref({ project: entry.project })}
            className="hover:underline"
          >
            {entry.project}
          </Link>
        </Detail>
        {entry.created && <Detail label="Started">{formatDate(entry.created)}</Detail>}
        {entry.updated && <Detail label="Updated">{formatDate(entry.updated)}</Detail>}
        {entry.repos.length > 0 && (
          <Detail label="Repos">
            {entry.repos.map((repo) => (
              <span key={repo}>{repo}</span>
            ))}
          </Detail>
        )}
        {entry.supersedes && (
          <Detail label="Replaces">
            <Reference path={entry.supersedes} titles={titles} />
          </Detail>
        )}
        {entry.related.length > 0 && (
          <Detail label="Related">
            {entry.related.map((related) => (
              <Reference key={related} path={related} titles={titles} />
            ))}
          </Detail>
        )}
      </>
    )}
    <Detail label="File">
      <code className="text-xs/5 break-all text-muted">{path}</code>
    </Detail>
  </dl>
);
