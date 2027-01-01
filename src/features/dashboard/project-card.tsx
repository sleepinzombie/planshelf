/**
 * @file The card of one project on the dashboard: its name, how many of its entries are active, how they are
 * spread over the statuses as a bar, and a link for each status that leads to those entries.
 */

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { listHref, ALL_STATUSES } from "@/lib/navigation/hrefs";
import { STATUS_COLUMNS, type ProjectSummary } from "@/lib/catalog/summary";

import { Icon } from "@/components/ui/icon";
import { projectColour } from "@/components/ui/project-colours";
import { StatusBar } from "@/components/ui/status-bar";
import { STATUS_COLOURS, UNKNOWN_STATUS_COLOUR } from "@/components/ui/status-colours";
import { CARD } from "@/components/ui/styles";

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
 * The card of one project. Its name's link is stretched over the whole card, and the other links sit
 * above it.
 * @param props - The component's props.
 * @param props.project - The project's counts.
 * @param props.index - The project's place among all projects, which decides its colour.
 * @returns The card.
 * @example
 * <ProjectCard project={summarise(entries)[0]} index={0} />
 */
export const ProjectCard = ({
  project,
  index,
}: {
  project: ProjectSummary;
  index: number;
}): ReactElement => (
  <li
    className={`${CARD} relative flex flex-col gap-3 p-5 transition-colors hover:border-muted/40`}
  >
    <div className="flex items-center justify-between gap-3 text-sm font-semibold">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className={`size-2.5 shrink-0 rounded-full ${projectColour(index)}`}
        />
        <Link
          prefetch={false}
          href={listHref({ project: project.project })}
          className="break-all after:absolute after:inset-0 after:rounded-2xl"
        >
          {project.project}
        </Link>
      </div>
      <Icon icon={ArrowRight} className="size-4 shrink-0 text-muted" />
    </div>
    <p className="flex flex-wrap items-baseline gap-x-2 text-muted">
      <span className="text-4xl font-semibold tracking-tight text-foreground tabular-nums">
        {project.counts.active ?? 0}
      </span>
      <span className="text-sm">
        active of{" "}
        <Link
          prefetch={false}
          href={listHref({ project: project.project, status: ALL_STATUSES })}
          className="relative z-10 py-1 hover:text-foreground hover:underline"
        >
          {project.total} {project.total === 1 ? "entry" : "entries"}
        </Link>
      </span>
    </p>
    <StatusBar project={project} />
    <div className="relative z-10 flex flex-wrap gap-x-3">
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
