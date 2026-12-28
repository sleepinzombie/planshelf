/**
 * @file The list of plans and docs, with the form that narrows it. The form is an ordinary GET
 * form, so it works without any script and every filtered view has its own address.
 */

import type { ReactElement } from "react";

import type { Entry } from "@/lib/catalog/entries";
import { projectColour } from "@/components/ui/project-colours";
import { CARD } from "@/components/ui/styles";
import { PageHeader } from "@/components/ui/page-header";

import { EntryFilters } from "./entry-filters";
import { EntryRow } from "./entry-row";
import { FilterChips } from "./filter-chips";
import type { Filters } from "./filters";
import { listView } from "./list-view";

/**
 * Renders the filter form and the entries that pass it.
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
  const { shown, hidden, projects, unusual, chips } = listView(entries, filters);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="List">
        Every plan and doc, narrowed by the filters. Each filtered view has its own address.
      </PageHeader>

      <EntryFilters filters={filters} projects={projects} unusual={unusual} />

      <div className="flex flex-col gap-3">
        <FilterChips chips={chips} />
        <p className="text-sm text-muted" role="status">
          Showing {shown.length} of {entries.length} {entries.length === 1 ? "entry" : "entries"}
          {hidden > 0 && ` (${hidden} finished or retired hidden)`}.
        </p>
      </div>

      {shown.length === 0 ? (
        <p className={`${CARD} text-muted`}>Nothing matches these filters.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {shown.map((entry) => (
            <EntryRow
              key={entry.path}
              entry={entry}
              colour={projectColour(projects.indexOf(entry.project))}
            />
          ))}
        </ul>
      )}
    </div>
  );
};
