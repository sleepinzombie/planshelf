/**
 * @file The dashboard: a headline about what matters, a pill for each status, a card for each project showing
 * how its entries are spread over the statuses, what needs attention, and the recent activity. Every
 * status and every project's count is a link to the list filtered to exactly those entries, so every
 * entry can be reached from here.
 */

import type { ReactElement } from "react";

import { PAGE_TITLE } from "@/components/ui/styles";
import { attentionItems } from "@/lib/catalog/attention";
import { summarise } from "@/lib/catalog/summary";
import type { Catalog } from "@/lib/catalog/catalog";

import { ActivityFeed } from "./activity-feed";
import { AttentionPanel } from "./attention-panel";
import { DashboardHeader } from "./dashboard-header";
import type { ActivityEntry } from "./load-activity";
import { ProjectCard } from "./project-card";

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
  if (projects.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className={PAGE_TITLE}>Plans and docs</h1>
        <p>No plans or docs were found in the repository.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3.5">
      <DashboardHeader
        sha={catalog.sha}
        projects={projects}
        entries={catalog.entries.length}
        active={
          catalog.entries.filter((entry) => entry.type === "plan" && entry.status === "active")
            .length
        }
        attention={attention.length}
      />

      <h2 className="sr-only">Projects</h2>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(18rem,100%),1fr))] gap-3.5">
        {projects.map((project, index) => (
          <ProjectCard key={project.project} project={project} index={index} />
        ))}
      </ul>

      {/* The attention card comes first, so that on a narrow screen it is not below the whole feed. */}
      <div className="grid items-start gap-3.5 xl:grid-flow-col-dense xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 xl:col-start-2">
          <AttentionPanel items={attention} />
        </div>
        <div className="min-w-0 xl:col-start-1">
          <ActivityFeed activity={activity} />
        </div>
      </div>
    </div>
  );
};
