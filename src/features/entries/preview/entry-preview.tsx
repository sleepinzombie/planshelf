/**
 * @file What the preview beside the list says about an entry: its title and summary, a link to the
 * document, the details from its front matter and its latest log entries. Everything that comes from
 * the file is shown as text or goes through the Markdown pipeline.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { DocumentDetails } from "@/components/panel/document-details";
import { LatestEntries } from "@/components/panel/latest-entries";
import { BUTTON } from "@/components/ui/styles";
import type { Entry } from "@/lib/catalog/entries";
import type { RepoContext } from "@/lib/markdown/context";
import { datedLogOf } from "@/lib/markdown/dated-log";
import { logHref, viewHref } from "@/lib/navigation/hrefs";

/** How many log entries the preview shows. */
const LOG_COUNT = 3;

/**
 * Renders the preview.
 * @param props - The component's props.
 * @param props.entry - The entry.
 * @param props.text - The whole file, front matter included.
 * @param props.titles - The title of every entry, by path.
 * @param props.context - The repository the document is in, which the links and images in the log are
 * pointed at.
 * @returns The preview.
 * @example
 * <EntryPreview entry={entry} text={text} titles={titles} context={context} />
 */
export const EntryPreview = ({
  entry,
  text,
  titles,
  context,
}: {
  entry: Entry;
  text: string;
  titles: ReadonlyMap<string, string>;
  context: RepoContext;
}): ReactElement => {
  const log = datedLogOf(text);
  return (
    <div className="flex flex-col divide-y divide-line px-5 [&>*]:py-5 [&>*:first-child]:pt-6">
      <div className="flex flex-col items-start gap-3">
        <h2 className="max-w-full pr-8 text-base font-semibold break-words">{entry.title}</h2>
        {entry.summary && <p className="max-w-full break-words text-muted">{entry.summary}</p>}
        <Link prefetch={false} href={viewHref(entry.path)} className={BUTTON}>
          Open the document
        </Link>
      </div>
      <DocumentDetails entry={entry} path={entry.path} titles={titles} />
      {log && (
        <LatestEntries
          entries={log}
          count={LOG_COUNT}
          href={logHref(entry.path)}
          context={context}
        />
      )}
      <p className="text-xs text-muted">
        <kbd>↑</kbd> <kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close
      </p>
    </div>
  );
};
