/**
 * @file The dashboard: a few headline numbers, a row for each project showing how its entries are
 * spread over the statuses, the recent activity, and beside them what needs attention and how many
 * entries have each status. Every number and every status is a link to
 * the list filtered to exactly those entries, so every entry can be reached from here.
 */

import type { ReactElement } from "react";

import { listHref } from "@/lib/navigation/hrefs";
import { PAGE_TITLE, SECTION_TITLE } from "@/components/ui/styles";
import { attentionItems } from "@/lib/catalog/attention";
import { summarise } from "@/lib/catalog/summary";
import type { Catalog } from "@/lib/catalog/catalog";

import { ActivityFeed } from "./activity-feed";
import { AttentionPanel } from "./attention-panel";
import type { ActivityEntry } from "./load-activity";
import { ProjectRow } from "./project-row";
import { StatCard } from "./stat-card";
import { StatusTotals } from "./status-totals";

/**
 * Renders the dashboard for a catalog.
 * @param props - The component's props.
 * @param props.catalog - What was read from the repository.
 * @param props.activity - The newest log entries across all plans and docs, newest first.
 * @returns The dashboard.
 * @example
 * <Dashboard catalog={result.catalog} activity={activity} />
 */
export const Dashboard = ({
  catalog,
  activity,
}: {
  catalog: Catalog;
  activity: readonly ActivityEntry[];
}): ReactElement => {
  const projects = summarise(catalog.entries);
  const attention = attentionItems(catalog);
  const totals = catalog.entries.length;
  /**
   * Counts the entries of one type with one status.
   * @param type - Plans or docs.
   * @param status - The status.
   * @returns How many entries there are.
   */
  const count = (type: "plan" | "doc", status: string): number =>
    catalog.entries.filter((entry) => entry.type === type && entry.status === status).length;
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className={PAGE_TITLE}>Plans and docs</h1>
        <p className="mt-1 text-sm text-muted">
          {totals} {totals === 1 ? "entry" : "entries"} in {projects.length}{" "}
          {projects.length === 1 ? "project" : "projects"}, read at commit{" "}
          <code>{catalog.sha.slice(0, 7)}</code>.
        </p>
      </header>

      {projects.length === 0 ? (
        <p>No plans or docs were found in the repository.</p>
      ) : (
        <>
          <section
            aria-label="Totals"
            className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-card lg:grid-cols-4"
          >
            <StatCard
              href={listHref({ type: "plan", status: "active" })}
              count={count("plan", "active")}
              label="Active plans"
            />
            <StatCard
              href={listHref({ type: "plan", status: "draft" })}
              count={count("plan", "draft")}
              label="Draft plans"
            />
            <StatCard
              href={listHref({ type: "doc", status: "current" })}
              count={count("doc", "current")}
              label="Current docs"
            />
            <StatCard
              href="/drift"
              count={attention.length}
              label="Need attention"
              tone={attention.length > 0 ? "warn" : undefined}
            />
          </section>

          <div className="grid gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_18rem] xl:grid-rows-[auto_1fr]">
            <section aria-labelledby="projects" className="flex flex-col">
              <h2 id="projects" className={SECTION_TITLE}>
                Projects
              </h2>
              <ul className="flex flex-col">
                {projects.map((project, index) => (
                  <ProjectRow key={project.project} project={project} index={index} />
                ))}
              </ul>
            </section>

            <div className="grid content-start gap-x-12 gap-y-8 sm:grid-cols-2 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:grid-cols-1">
              <AttentionPanel items={attention} />
              <StatusTotals projects={projects} />
            </div>

            <ActivityFeed activity={activity} />
          </div>
        </>
      )}
    </div>
  );
};
