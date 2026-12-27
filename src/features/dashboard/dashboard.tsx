/**
 * @file The dashboard: a few headline numbers, a card for each project showing how its entries are
 * spread over the statuses, and what needs attention. Every number and every status is a link to
 * the list filtered to exactly those entries, so every entry can be reached from here.
 */

import type { ReactElement } from "react";

import { listHref } from "@/lib/navigation/hrefs";
import { attentionItems } from "@/lib/catalog/attention";
import { summarise } from "@/lib/catalog/summary";
import type { Catalog } from "@/lib/catalog/catalog";

import { ActivityFeed } from "./activity-feed";
import { AttentionPanel } from "./attention-panel";
import type { ActivityEntry } from "./load-activity";
import { ProjectCard } from "./project-card";
import { StatCard } from "./stat-card";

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
        <h1 className="text-3xl font-semibold tracking-tight">Plans and docs</h1>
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
          <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <section aria-labelledby="projects" className="flex flex-col gap-3">
              <h2 id="projects" className="text-lg font-semibold tracking-tight">
                Projects
              </h2>
              <ul className="flex flex-col gap-3">
                {projects.map((project) => (
                  <ProjectCard key={project.project} project={project} />
                ))}
              </ul>
            </section>

            <AttentionPanel items={attention} />
          </div>

          <ActivityFeed activity={activity} />
        </>
      )}
    </div>
  );
};
