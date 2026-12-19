/**
 * @file The list of pull requests and issues a document mentions, on its Read page. It is built
 * from the links the document already has, so it needs no request to GitHub and can say nothing
 * about a title or whether a pull request is still open. A merged marker comes only from the
 * document's own log.
 */

import type { ReactElement } from "react";

import { LogTagBadges } from "@/components/markdown/log-tag-badges";
import { formatDate } from "@/lib/format/date";
import type { ReferenceRow } from "@/lib/markdown/reference-rows";
import { referenceKey, referenceUrl } from "@/lib/markdown/references";

/**
 * Says when a reference appears in the log.
 * @param row - The row.
 * @returns The dates in words, or an empty text when no log entry names the reference.
 */
const datesOf = (row: ReferenceRow): string => {
  if (row.first === null || row.last === null) {
    return "";
  }
  return row.first === row.last
    ? formatDate(row.first)
    : `${formatDate(row.first)} to ${formatDate(row.last)}`;
};

/**
 * Renders the list.
 * @param props - The component's props.
 * @param props.rows - What the document mentions, in the order to list it.
 * @returns A collapsible card, or nothing when the document mentions no reference.
 * @example
 * <ReferencedLinks rows={rowsOf(references, log, context.repos)} />
 */
export const ReferencedLinks = ({
  rows,
}: {
  rows: readonly ReferenceRow[];
}): ReactElement | null =>
  rows.length === 0 ? null : (
    <details className="rounded-xl border border-line bg-surface text-sm">
      <summary className="cursor-pointer px-4 py-3 font-semibold">
        Pull requests and issues mentioned ({rows.length})
      </summary>
      <ul className="flex flex-col divide-y divide-line border-t border-line px-4">
        {rows.map((row) => (
          <li
            key={referenceKey(row.reference)}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2"
          >
            <a
              href={referenceUrl(row.reference)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="min-w-0 font-medium break-all"
            >
              {referenceKey(row.reference)}
            </a>
            {row.merged && <LogTagBadges tags={{ tags: ["merged"], version: null }} />}
            <span className="text-xs text-muted">
              {row.count} {row.count === 1 ? "mention" : "mentions"}
            </span>
            <span className="text-xs text-muted">{datesOf(row)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
