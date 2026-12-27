/**
 * @file The colour of each status, in one place, so a status looks the same beside its name, before
 * its count and in the bar that shows a project's spread. Every class is written out in full,
 * because Tailwind only creates the classes it finds written in the source.
 */

/** The classes that colour one status. */
export type StatusColour = {
  /** The background of a dot. */
  dot: string;
  /** The fill of a part of the bar. */
  fill: string;
};

/** The colour of each status a plan or a doc can have. */
export const STATUS_COLOURS: Readonly<Record<string, StatusColour>> = {
  active: { dot: "bg-ok", fill: "fill-ok" },
  draft: { dot: "bg-muted/60", fill: "fill-muted/60" },
  done: { dot: "bg-info", fill: "fill-info" },
  abandoned: { dot: "bg-muted/30", fill: "fill-muted/30" },
  current: { dot: "bg-teal", fill: "fill-teal" },
  outdated: { dot: "bg-warn", fill: "fill-warn" },
  archived: { dot: "bg-muted/30", fill: "fill-muted/30" },
};

/** The colour of a status nobody knows, which is the colour for a mistake. */
export const UNKNOWN_STATUS_COLOUR: StatusColour = { dot: "bg-bad", fill: "fill-bad" };
