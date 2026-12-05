/**
 * @file The coloured label that shows a plan's or doc's status. It is made here, from the status
 * text alone, and never from an image a file points to.
 */

import type { ReactElement } from "react";

const COLOURS: Record<string, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  draft: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  done: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  abandoned: "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
  current: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  outdated: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  archived: "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-400",
};

const UNKNOWN = "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";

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
