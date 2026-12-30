/**
 * @file The bar that shows how a project's entries are spread over the statuses, which the
 * dashboard and the public home page both draw.
 */

import type { ReactElement } from "react";

import { STATUS_COLUMNS, type ProjectSummary } from "@/lib/catalog/summary";

import { STATUS_COLOURS, UNKNOWN_STATUS_COLOUR } from "./status-colours";

/** The space between two parts of the bar, in hundredths of its width. */
const GAP = 0.6;

/**
 * Renders the bar. It is drawn as an SVG with the widths as attributes, because the page's Content
 * Security Policy does not allow the inline styles a width would otherwise need. The counts beside
 * it say the same in words, so the bar is decoration.
 * @param props - The component's props.
 * @param props.project - The project's counts.
 * @param props.className - Where the bar goes in what is around it.
 * @returns The bar.
 * @example
 * <StatusBar project={summarise(entries)[0]} />
 */
export const StatusBar = ({
  project,
  className = "",
}: {
  project: ProjectSummary;
  className?: string;
}): ReactElement => {
  const parts = [
    ...STATUS_COLUMNS.map((status) => ({
      key: status,
      count: project.counts[status] ?? 0,
      fill: (STATUS_COLOURS[status] ?? UNKNOWN_STATUS_COLOUR).fill,
    })),
    { key: "other", count: project.other, fill: UNKNOWN_STATUS_COLOUR.fill },
  ].filter((part) => part.count > 0);
  let start = 0;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      className={`h-1.5 w-full overflow-hidden rounded-full ${className}`}
    >
      {parts.map((part, index) => {
        const width = (part.count / project.total) * 100;
        const x = start;
        start += width;
        return (
          <rect
            key={part.key}
            x={x}
            width={Math.max(index === parts.length - 1 ? width : width - GAP, 0)}
            height="8"
            className={part.fill}
          />
        );
      })}
    </svg>
  );
};
