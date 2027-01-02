/**
 * @file The list of plans and docs, with the tabs and the filters that narrow it, and a preview of the
 * chosen entry beside it. What is chosen is in the address, so every view can be linked and survives a
 * reload.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { projectColour } from "@/components/ui/project-colours";
import { CARD } from "@/components/ui/styles";
import type { Entry } from "@/lib/catalog/entries";
import { listHref } from "@/lib/navigation/hrefs";

import { EntryFilters } from "./entry-filters";
import { EntryRow } from "./entry-row";
import type { Filters } from "./filters";
import { listView, type EntryGroup } from "./list-view";
import { PreviewArea } from "./preview/preview-area";
import { PreviewSwitch } from "./preview/preview-choice";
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
  <section aria-label={project ?? "Entries"} className={`${CARD} p-2`}>
    {project !== null && (
      <h2 className="flex items-center gap-2.5 px-3 py-2 text-sm font-semibold">
        <span
          aria-hidden="true"
          className={`size-2.5 shrink-0 rounded-full ${colourOf(project)}`}
        />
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
    <ul className="flex flex-col gap-0.5">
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
 * @param props.chosen - The path of the entry to preview, or null for none.
 * @param props.preview - The preview of that entry.
 * @returns The list.
 * @example
 * <EntryList entries={catalog.entries} filters={parseFilters(await searchParams)} />
 */
export const EntryList = ({
  entries,
  filters,
  chosen = null,
  preview,
}: {
  entries: readonly Entry[];
  filters: Filters;
  chosen?: string | null;
  preview?: ReactNode;
}): ReactElement => {
  const { shown, groups, hidden, tabs, projects, kinds } = listView(entries, filters);
  /**
   * Gives a project the colour it has everywhere else, from its place among all projects.
   * @param project - The project.
   * @returns The class with its colour.
   */
  const colourOf = (project: string): string => projectColour(projects.indexOf(project));
  return (
    <div className="group/list flex min-w-0 flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <PageHeader title="List">
          <p role="status">
            Showing {shown} of {entries.length} {entries.length === 1 ? "entry" : "entries"}
            {hidden > 0 && ` (${hidden} finished or retired hidden)`}.
          </p>
        </PageHeader>
        <PreviewSwitch />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusTabs tabs={tabs} />
        <EntryFilters filters={filters} projects={projects} kinds={kinds} />
      </div>

      <PreviewArea filters={filters} chosen={chosen} preview={preview}>
        {/* The preview is busy while another entry is on its way, which does not fade the list. */}
        <div className="@container min-w-0 transition-opacity group-has-[[aria-busy=true]:not([data-preview])]/list:opacity-50">
          {groups.length === 0 ? (
            <p className={`${CARD} text-muted`}>Nothing matches these filters.</p>
          ) : (
            <div className="flex flex-col gap-3">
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
      </PreviewArea>
    </div>
  );
};
