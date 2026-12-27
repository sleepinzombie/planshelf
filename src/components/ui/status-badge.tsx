/**
 * @file The label that shows a plan's or doc's status: a coloured dot and the status. It is made here, from the status
 * text alone, and never from an image a file points to.
 */

import type { ReactElement } from "react";

import { STATUS_COLOURS, UNKNOWN_STATUS_COLOUR } from "./status-colours";

/**
 * Renders a status. A status the repository does not use, or none at all, is red, so
 * a mistake in a file is seen instead of passing as ordinary.
 * @param props - The component's props.
 * @param props.status - The status text from the file. Empty when the file has none.
 * @param props.known - Whether the status is one its entry's type can have.
 * @returns The label.
 * @example
 * <StatusBadge status="active" known />
 */
export const StatusBadge = ({
  status,
  known,
}: {
  status: string;
  known: boolean;
}): ReactElement => (
  <span
    className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
      known ? "text-foreground" : "text-bad"
    }`}
  >
    <span
      aria-hidden="true"
      className={`size-2 shrink-0 rounded-full ${
        (known ? (STATUS_COLOURS[status] ?? UNKNOWN_STATUS_COLOUR) : UNKNOWN_STATUS_COLOUR).dot
      }`}
    />
    {status || "no status"}
  </span>
);
