/**
 * @file The card of one project on the dashboard: its name, how its entries are spread over the
 * statuses as a bar, and a pill for each status that links to those entries.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { listHref, ALL_STATUSES } from "@/lib/plans/filters";
import { STATUS_COLUMNS, type ProjectSummary } from "@/lib/plans/summary";

import { CARD } from "./card-styles";

/**
 * The colour of each status, as the full class names Tailwind needs to see, once for a dot and
 * once for a part of the bar. Anything else is shown as the colour for a mistake.
 */
const SWATCH: Readonly<Record<string, { dot: string; fill: string }>> = {
  active: { dot: "bg-ok", fill: "fill-ok" },
  draft: { dot: "bg-muted/60", fill: "fill-muted/60" },
  done: { dot: "bg-info", fill: "fill-info" },
  abandoned: { dot: "bg-line", fill: "fill-line" },
  current: { dot: "bg-ok", fill: "fill-ok" },
  outdated: { dot: "bg-warn", fill: "fill-warn" },
  archived: { dot: "bg-line", fill: "fill-line" },
};

const OTHER_SWATCH = { dot: "bg-bad", fill: "fill-bad" };

/**
 * A link shaped like a pill, which is how a status shows on a project's card.
 * @param props - The component's props.
 * @param props.href - Where the entries are.
 * @param props.dot - The class that colours the dot in front of the label.
 * @param props.children - The label and the count.
 * @returns The pill.
 */
const Pill = ({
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
    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-xs text-muted transition-colors hover:text-foreground"
  >
    <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
    {children}
  </Link>
);

/**
 * The bar that shows how a project's entries are spread over the statuses. It is drawn as an SVG
 * with the widths as attributes, because the page's Content Security Policy does not allow the
 * inline styles a width would otherwise need. The pills below it say the same in words, so the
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
      fill: (SWATCH[status] ?? OTHER_SWATCH).fill,
    })),
    { key: "other", count: project.other, fill: OTHER_SWATCH.fill },
  ].filter((part) => part.count > 0);
  let start = 0;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      className="h-2 w-full overflow-hidden rounded-full bg-raised"
    >
      {parts.map((part) => {
        const width = (part.count / project.total) * 100;
        const x = start;
        start += width;
        return (
          <rect
            key={part.key}
            x={x}
            width={Math.max(width - 0.6, 0)}
            height="8"
            className={part.fill}
          />
        );
      })}
    </svg>
  );
};

/**
 * The card of one project.
 * @param props - The component's props.
 * @param props.project - The project's counts.
 * @returns The card.
 * @example
 * <ProjectCard project={summarise(entries)[0]} />
 */
export const ProjectCard = ({ project }: { project: ProjectSummary }): ReactElement => (
  <li className={`${CARD} flex flex-col gap-4`}>
    <div className="flex items-baseline justify-between gap-3">
      <Link
        prefetch={false}
        href={listHref({ project: project.project })}
        className="py-1 font-semibold break-all hover:text-accent"
      >
        {project.project}
      </Link>
      <Link
        prefetch={false}
        href={listHref({ project: project.project, status: ALL_STATUSES })}
        className="py-1 text-sm whitespace-nowrap text-muted hover:text-foreground hover:underline"
      >
        {project.total} {project.total === 1 ? "entry" : "entries"}
      </Link>
    </div>
    <Bar project={project} />
    <div className="flex flex-wrap gap-2">
      {STATUS_COLUMNS.filter((status) => (project.counts[status] ?? 0) > 0).map((status) => (
        <Pill
          key={status}
          href={listHref({ project: project.project, status })}
          dot={(SWATCH[status] ?? OTHER_SWATCH).dot}
        >
          {status}{" "}
          <b className="font-semibold text-foreground tabular-nums">{project.counts[status]}</b>
        </Pill>
      ))}
      {project.other > 0 && (
        <Pill
          href={listHref({ project: project.project, status: ALL_STATUSES })}
          dot={OTHER_SWATCH.dot}
        >
          other <b className="font-semibold text-foreground tabular-nums">{project.other}</b>
        </Pill>
      )}
    </div>
  </li>
);
