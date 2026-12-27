/**
 * @file The row of one project on the dashboard: its name, how its entries are spread over the
 * statuses as a bar, and a link for each status that leads to those entries.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { listHref, ALL_STATUSES } from "@/lib/navigation/hrefs";
import { STATUS_COLUMNS, type ProjectSummary } from "@/lib/catalog/summary";

import { projectColour } from "@/components/ui/project-colours";
import { STATUS_COLOURS, UNKNOWN_STATUS_COLOUR } from "@/components/ui/status-colours";

/** The space between two parts of the bar, in hundredths of its width. */
const GAP = 0.6;

/**
 * A link to a project's entries with one status.
 * @param props - The component's props.
 * @param props.href - Where the entries are.
 * @param props.dot - The class that colours the dot in front of the label.
 * @param props.children - The label and the count.
 * @returns The link.
 */
const StatusLink = ({
  href,
  dot,
  children,
}: {
  href: string;
  dot: string;
  children: ReactNode;
}): ReactElement => (
  <Link
    prefetch={false}
    href={href}
    className="inline-flex items-center gap-1.5 py-1.5 text-xs text-muted transition-colors hover:text-foreground sm:py-0.5"
  >
    <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
    {children}
  </Link>
);

/**
 * The bar that shows how a project's entries are spread over the statuses. It is drawn as an SVG
 * with the widths as attributes, because the page's Content Security Policy does not allow the
 * inline styles a width would otherwise need. The links below it say the same in words, so the
 * bar is decoration.
 * @param props - The component's props.
 * @param props.project - The project's counts.
 * @returns The bar.
 */
const Bar = ({ project }: { project: ProjectSummary }): ReactElement => {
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
      className="h-1.5 w-full overflow-hidden rounded-full max-sm:col-span-2 sm:col-start-2 sm:row-start-1"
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

/**
 * The row of one project.
 * @param props - The component's props.
 * @param props.project - The project's counts.
 * @param props.index - The project's place among all projects, which decides its colour.
 * @returns The row.
 * @example
 * <ProjectRow project={summarise(entries)[0]} index={0} />
 */
export const ProjectRow = ({
  project,
  index,
}: {
  project: ProjectSummary;
  index: number;
}): ReactElement => (
  <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1.5 border-b border-line py-3.5 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto]">
    <div className="flex min-w-0 items-center gap-2.5 text-sm font-medium">
      <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-sm ${projectColour(index)}`} />
      <Link
        prefetch={false}
        href={listHref({ project: project.project })}
        className="py-1 break-all hover:underline"
      >
        {project.project}
      </Link>
    </div>
    <Link
      prefetch={false}
      href={listHref({ project: project.project, status: ALL_STATUSES })}
      className="py-1 text-sm whitespace-nowrap text-muted tabular-nums hover:text-foreground hover:underline sm:col-start-3"
    >
      {project.total} {project.total === 1 ? "entry" : "entries"}
    </Link>
    <Bar project={project} />
    <div className="flex flex-wrap gap-x-4 max-sm:col-span-2 sm:col-span-2 sm:col-start-2">
      {STATUS_COLUMNS.filter((status) => (project.counts[status] ?? 0) > 0).map((status) => (
        <StatusLink
          key={status}
          href={listHref({ project: project.project, status })}
          dot={(STATUS_COLOURS[status] ?? UNKNOWN_STATUS_COLOUR).dot}
        >
          {status}{" "}
          <b className="font-medium text-foreground tabular-nums">{project.counts[status]}</b>
        </StatusLink>
      ))}
      {project.other > 0 && (
        <StatusLink
          href={listHref({ project: project.project, status: ALL_STATUSES })}
          dot={UNKNOWN_STATUS_COLOUR.dot}
        >
          other <b className="font-medium text-foreground tabular-nums">{project.other}</b>
        </StatusLink>
      )}
    </div>
  </li>
);
