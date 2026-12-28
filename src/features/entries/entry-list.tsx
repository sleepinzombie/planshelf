/**
 * @file The list of plans and docs, with the tabs and the filters that narrow it. What is chosen is in
 * the address, so every view can be linked and survives a reload.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { projectColour } from "@/components/ui/project-colours";
import { CARD } from "@/components/ui/styles";
import type { Entry } from "@/lib/catalog/entries";
import { listHref } from "@/lib/navigation/hrefs";

import { EntryFilters } from "./entry-filters";
import { EntryRow } from "./entry-row";
import type { Filters } from "./filters";
import { listView, type EntryGroup } from "./list-view";
import { StatusTabs } from "./status-tabs";

/**
 * Renders entries shown together, under the name of their project when they are grouped by it.
 * @param props - The component's props.
 * @param props.group - The entries.
 * @param props.filters - The filters that are set, which the link to the project keeps.
 * @param props.colourOf - Gives the class with a project's colour.
 * @returns The rows.
 */
const Group = ({
  group: { project, entries },
  filters,
  colourOf,
}: {
  group: EntryGroup;
  filters: Filters;
  colourOf: (project: string) => string;
}): ReactElement => (
  <section aria-label={project ?? "Entries"}>
    {project !== null && (
      <h2 className="flex items-center gap-2.5 border-b border-line bg-raised px-4 py-2 text-sm font-medium">
        <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-sm ${colourOf(project)}`} />
        <Link
          prefetch={false}
          href={listHref({ ...filters, project })}
          className="min-w-0 break-words hover:underline"
        >
          {project}
        </Link>
        <span className="font-normal text-muted tabular-nums">{entries.length}</span>
      </h2>
    )}
    <ul className="flex flex-col divide-y divide-line">
      {entries.map((entry) => (
        <EntryRow
          key={entry.path}
          entry={entry}
          colour={project === null && filters.project === "" ? colourOf(entry.project) : undefined}
        />
      ))}
    </ul>
  </section>
);

/**
 * Renders the tabs, the filters and the entries that pass them. The rows fade while another view is
 * being fetched, which the tabs and the filters say with `aria-busy`.
 * @param props - The component's props.
 * @param props.entries - Every entry in the repository.
 * @param props.filters - The filters from the query string.
 * @returns The list.
 * @example
 * <EntryList entries={catalog.entries} filters={parseFilters(await searchParams)} />
 */
export const EntryList = ({
  entries,
  filters,
}: {
  entries: readonly Entry[];
  filters: Filters;
}): ReactElement => {
  const { shown, groups, hidden, tabs, projects, kinds } = listView(entries, filters);
  /**
   * Gives a project the colour it has everywhere else, from its place among all projects.
   * @param project - The project.
   * @returns The class with its colour.
   */
  const colourOf = (project: string): string => projectColour(projects.indexOf(project));
  return (
    <div className="group/list flex flex-col gap-5">
      <PageHeader title="List">
        <p role="status">
          Showing {shown} of {entries.length} {entries.length === 1 ? "entry" : "entries"}
          {hidden > 0 && ` (${hidden} finished or retired hidden)`}.
        </p>
      </PageHeader>

      <div className="flex flex-col gap-3">
        <StatusTabs tabs={tabs} />
        <EntryFilters filters={filters} projects={projects} kinds={kinds} />
      </div>

      <div className="transition-opacity group-has-[[aria-busy=true]]/list:opacity-50">
        {groups.length === 0 ? (
          <p className={`${CARD} text-muted`}>Nothing matches these filters.</p>
        ) : (
          <div className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
            {groups.map((group) => (
              <Group
                key={group.project ?? ""}
                group={group}
                filters={filters}
                colourOf={colourOf}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
