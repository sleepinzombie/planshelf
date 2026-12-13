/**
 * @file The colour of each status, in one place, so a status looks the same in its badge, in the
 * dot before its count and in the bar that shows a project's spread. Every class is written out in
 * full, because Tailwind only creates the classes it finds written in the source.
 */

/** The classes that colour one status. */
export type StatusColour = {
  /** The background and text of a badge. */
  badge: string;
  /** The background of a dot. */
  dot: string;
  /** The fill of a part of the bar. */
  fill: string;
};

/** The colour of each status a plan or a doc can have. */
export const STATUS_COLOURS: Readonly<Record<string, StatusColour>> = {
  active: { badge: "bg-ok/15 text-ok", dot: "bg-ok", fill: "fill-ok" },
  draft: { badge: "bg-raised text-muted", dot: "bg-muted/60", fill: "fill-muted/60" },
  done: { badge: "bg-info/15 text-info", dot: "bg-info", fill: "fill-info" },
  abandoned: { badge: "bg-raised text-muted", dot: "bg-line", fill: "fill-line" },
  current: { badge: "bg-ok/15 text-ok", dot: "bg-ok", fill: "fill-ok" },
  outdated: { badge: "bg-warn/15 text-warn", dot: "bg-warn", fill: "fill-warn" },
  archived: { badge: "bg-raised text-muted", dot: "bg-line", fill: "fill-line" },
};

/** The colour of a status nobody knows, which is the colour for a mistake. */
export const UNKNOWN_STATUS_COLOUR: StatusColour = {
  badge: "bg-bad/15 text-bad",
  dot: "bg-bad",
  fill: "fill-bad",
};
