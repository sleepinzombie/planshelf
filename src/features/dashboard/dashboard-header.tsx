/**
 * @file The top of the dashboard: the commit that was read, the headline that says what matters, how much
 * there is, and the count of each status.
 */

import type { ReactElement } from "react";

import type { ProjectSummary } from "@/lib/catalog/summary";

import { headline } from "./headline";
import { StatusTotals } from "./status-totals";

/**
 * Renders the header.
 * @param props - The component's props.
 * @param props.sha - The commit the repository was read at.
 * @param props.projects - Every project's counts.
 * @param props.entries - How many entries there are.
 * @param props.active - How many plans are active.
 * @param props.attention - How many things need attention.
 * @returns The header.
 * @example
 * <DashboardHeader sha={catalog.sha} projects={projects} entries={15} active={4} attention={2} />
 */
export const DashboardHeader = ({
  sha,
  projects,
  entries,
  active,
  attention,
}: {
  sha: string;
  projects: readonly ProjectSummary[];
  entries: number;
  active: number;
  attention: number;
}): ReactElement => {
  const words = headline(active, attention);
  return (
    <header className="flex flex-col items-center gap-4 pt-2 pb-2 text-center sm:pt-6">
      <p className="flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1 text-xs text-muted">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-ok" />
        <span>
          Read at commit <code>{sha.slice(0, 7)}</code>
        </span>
      </p>
      <h1 className="text-4xl leading-[1.08] font-semibold tracking-[-0.045em] text-balance sm:text-5xl lg:text-[3.375rem]">
        <span className="block">{words.plans} </span>
        <span className="app-gradient-text mx-auto block w-fit pb-1">{words.attention}</span>
      </h1>
      <p className="text-base text-muted">
        {entries} {entries === 1 ? "entry" : "entries"} in {projects.length}{" "}
        {projects.length === 1 ? "project" : "projects"}.
      </p>
      <StatusTotals projects={projects} />
    </header>
  );
};
