/**
 * @file The rows of the list of pull requests and issues a document mentions. A row always has the
 * link, how many places mention it and the dates from the log. When GitHub answered for a reference,
 * the row also has its title, as plain text, and its state, and GitHub's state replaces the merged
 * marker read from the log. A reference GitHub did not answer for keeps the row it always had.
 */

import type { ReactElement } from "react";

import { LogTagBadges } from "@/components/markdown/log-tag-badges";
import { formatDate } from "@/lib/format/date";
import type { ReferenceDetail } from "@/lib/github/reference-details";
import type { ReferenceRow } from "@/lib/markdown/reference-rows";
import { referenceKey, referenceUrl } from "@/lib/markdown/references";

import { ReferenceStateBadge } from "./reference-state-badge";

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
 * Renders the rows.
 * @param props - The component's props.
 * @param props.rows - What the document mentions, in the order to list it.
 * @param props.details - What GitHub said about the references it answered for, by
 * `owner/name#number`. Missing or empty gives the rows without titles and states.
 * @returns The list.
 * @example
 * <ReferenceList rows={rows} details={new Map()} />
 */
export const ReferenceList = ({
  rows,
  details,
}: {
  rows: readonly ReferenceRow[];
  details?: ReadonlyMap<string, ReferenceDetail>;
}): ReactElement => (
  <ul className="flex flex-col gap-3 pt-3">
    {rows.map((row) => {
      const key = referenceKey(row.reference);
      const detail = details?.get(key);
      return (
        <li key={key} className="flex flex-col gap-0.5">
          {detail && <span className="min-w-0 break-words">{detail.title}</span>}
          <a
            href={referenceUrl(row.reference)}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={`min-w-0 break-all hover:underline ${detail ? "text-xs text-muted" : "font-medium"}`}
          >
            {key}
          </a>
          <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
            {detail && <ReferenceStateBadge state={detail.state} />}
            {!detail && row.merged && <LogTagBadges tags={{ tags: ["merged"], version: null }} />}
            <span>
              {row.count} {row.count === 1 ? "mention" : "mentions"}
            </span>
          </span>
          {row.first !== null && <span className="text-xs text-muted">{datesOf(row)}</span>}
        </li>
      );
    })}
  </ul>
);
