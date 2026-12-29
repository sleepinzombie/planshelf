/**
 * @file The list of pull requests and issues a document mentions, in the side panel of its Read page. It is built from
 * the links the document already has, so without the lookup it needs no request to GitHub and says
 * nothing about a title or whether a pull request is still open. A merged marker then comes only from
 * the document's own log.
 *
 * With the lookup, the list is sent at once with the same rows, and GitHub's answer is streamed in
 * behind it, so the page never waits for GitHub. The element that opens and closes stays put and only
 * the rows are swapped, so a list the reader has opened stays open. Whatever goes wrong with the lookup,
 * the rows stay as they were.
 */

import { ChevronRight } from "lucide-react";
import { Suspense, type ReactElement } from "react";

import { Icon } from "@/components/ui/icon";
import type { ReferenceDetail } from "@/lib/github/reference-details";
import type { ReferenceRow } from "@/lib/markdown/reference-rows";

import { ReferenceList } from "./reference-list";
import { PANEL_HEADING } from "@/components/ui/styles";

/** The longest list that starts open. A longer one would push the rest of the panel out of view. */
const SHOWN_AT_MOST = 5;

/** What GitHub said, by `owner/name#number`. */
type Details = ReadonlyMap<string, ReferenceDetail>;

/**
 * Waits for GitHub's answer and renders the rows with it.
 * @param props - The component's props.
 * @param props.rows - What the document mentions.
 * @param props.details - The pending answer.
 * @returns The list, with titles and states for what GitHub answered for.
 */
const AnsweredList = async ({
  rows,
  details,
}: {
  rows: readonly ReferenceRow[];
  details: Promise<Details>;
}): Promise<ReactElement> => <ReferenceList rows={rows} details={await details} />;

/**
 * Renders the list.
 * @param props - The component's props.
 * @param props.rows - What the document mentions, in the order to list it.
 * @param props.details - What GitHub said, or the pending answer, which is streamed in when it
 * arrives. Missing means no lookup, and the rows are shown as they are.
 * @returns A list that opens and closes, or nothing when the document mentions no reference.
 * @example
 * <ReferencedLinks rows={rowsOf(references, log, context.repos)} details={lookup?.(refs)} />
 */
export const ReferencedLinks = ({
  rows,
  details,
}: {
  rows: readonly ReferenceRow[];
  details?: Details | Promise<Details>;
}): ReactElement | null =>
  rows.length === 0 ? null : (
    <details open={rows.length <= SHOWN_AT_MOST} className="group/references">
      <summary
        className={`${PANEL_HEADING} flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden`}
      >
        Pull requests and issues ({rows.length})
        <Icon
          icon={ChevronRight}
          className="size-4 transition-transform group-open/references:rotate-90"
        />
      </summary>
      {details instanceof Promise ? (
        <Suspense fallback={<ReferenceList rows={rows} />}>
          <AnsweredList rows={rows} details={details} />
        </Suspense>
      ) : (
        <ReferenceList rows={rows} details={details} />
      )}
    </details>
  );
