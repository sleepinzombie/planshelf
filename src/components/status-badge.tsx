/**
 * @file The coloured label that shows a plan's or doc's status. It is made here, from the status
 * text alone, and never from an image a file points to.
 */

import type { ReactElement } from "react";

const COLOURS: Record<string, string> = {
  active: "bg-ok/15 text-ok",
  draft: "bg-raised text-muted",
  done: "bg-info/15 text-info",
  abandoned: "bg-raised text-muted",
  current: "bg-ok/15 text-ok",
  outdated: "bg-warn/15 text-warn",
  archived: "bg-raised text-muted",
};

const UNKNOWN = "bg-bad/15 text-bad";

/**
 * Renders a status as a badge. A status the repository does not use, or none at all, is red, so
 * a mistake in a file is seen instead of passing as ordinary.
 * @param props - The component's props.
 * @param props.status - The status text from the file. Empty when the file has none.
 * @param props.known - Whether the status is one its entry's type can have.
 * @returns The badge.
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
    className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
      known ? (COLOURS[status] ?? UNKNOWN) : UNKNOWN
    }`}
  >
    {status || "no status"}
  </span>
);
