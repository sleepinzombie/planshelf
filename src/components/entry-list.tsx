/**
 * @file The list of plans and docs, with the form that narrows it. The form is an ordinary GET
 * form, so it works without any script and every filtered view has its own address.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import {
  ALL_STATUSES,
  applyFilters,
  hasKnownStatus,
  listHref,
  sortForList,
  type Filters,
} from "@/lib/plans/filters";
import { DOC_KINDS, DOC_ORDER, PLAN_ORDER, type Entry } from "@/lib/plans/entries";
import { formatDate } from "@/lib/plans/format-date";
import { viewHref } from "@/lib/plans/routes";

import { CARD } from "./card-styles";
import { BUTTON, BUTTON_PRIMARY } from "./form-styles";
import { PageHeader } from "./page-header";
import { SelectField } from "./select-field";
import { StatusBadge } from "./status-badge";

/**
 * Describes the filters that are set, each with the address of the list without it, so a chip
 * removes exactly one filter. The default status filter is not a chip, since it is not a choice.
 * @param filters - The filters from the query string.
 * @returns The chips, in the order of the form.
 */
const activeFilters = (filters: Filters): { label: string; without: string }[] =>
  (
    [
      ["Project", "project"],
      ["Type", "type"],
      ["Status", "status"],
      ["Kind", "kind"],
    ] as const
  )
    .filter(([, name]) => filters[name] !== "")
    .map(([label, name]) => ({
      label: `${label}: ${filters[name] === ALL_STATUSES ? "all" : filters[name]}`,
      without: listHref({ ...filters, [name]: "" }),
    }));

/**
 * One labelled drop-down of the filter form.
 * @param props - The component's props.
 * @param props.name - The query parameter the drop-down sets.
 * @param props.label - Its visible label.
 * @param props.value - The option that is selected.
 * @param props.options - The choices, each with the value it sets and the text it shows.
 * @returns The labelled drop-down.
 */
const Filter = ({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value: string;
  options: readonly { value: string; text: string }[];
}): ReactElement => (
  <label className="flex flex-col gap-1 text-sm">
    <span className="font-medium text-muted">{label}</span>
    <SelectField name={name} defaultValue={value}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.text}
        </option>
      ))}
    </SelectField>
  </label>
);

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
  const shown = sortForList(applyFilters(entries, filters));
  // Without a status filter, finished and retired entries are left out. Say how many, so nobody
  // wonders where an entry went, and say nothing when none are.
  const hidden =
    filters.status === ""
      ? applyFilters(entries, { ...filters, status: ALL_STATUSES }).length - shown.length
      : 0;
  const projects = [...new Set(entries.map((entry) => entry.project))].sort();
  // Any status a file uses is offered, so an entry with a mistake in it can be found.
  const known = new Set<string>([...PLAN_ORDER, ...DOC_ORDER]);
  const unusual = [...new Set(entries.map((entry) => entry.status))]
    .filter((status) => status !== "" && !known.has(status))
    .sort();
  const chips = activeFilters(filters);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="List">
        Every plan and doc, narrowed by the filters. Each filtered view has its own address.
      </PageHeader>

      <form method="get" action="/entries" className={`${CARD} flex flex-wrap items-end gap-4`}>
        <Filter
          name="project"
          label="Project"
          value={filters.project}
          options={[
            { value: "", text: "All projects" },
            ...projects.map((project) => ({ value: project, text: project })),
          ]}
        />
        <Filter
          name="type"
          label="Type"
          value={filters.type}
          options={[
            { value: "", text: "Plans and docs" },
            { value: "plan", text: "Plans" },
            { value: "doc", text: "Docs" },
          ]}
        />
        <Filter
          name="status"
          label="Status"
          value={filters.status}
          options={[
            { value: "", text: "Worth reading" },
            { value: ALL_STATUSES, text: "All statuses" },
            ...[...PLAN_ORDER, ...DOC_ORDER, ...unusual].map((status) => ({
              value: status,
              text: status,
            })),
          ]}
        />
        <Filter
          name="kind"
          label="Kind"
          value={filters.kind}
          options={[
            { value: "", text: "All kinds" },
            ...DOC_KINDS.map((kind) => ({ value: kind, text: kind })),
          ]}
        />
        <button type="submit" className={BUTTON_PRIMARY}>
          Apply
        </button>
        <Link prefetch={false} href="/entries" className={BUTTON}>
          Reset
        </Link>
      </form>

      <div className="flex flex-col gap-3">
        {chips.length > 0 && (
          <ul aria-label="Filters that are set" className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <li key={chip.label}>
                <Link
                  prefetch={false}
                  href={chip.without}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-xs text-muted transition-colors hover:text-foreground"
                >
                  {chip.label}
                  <span aria-hidden="true">×</span>
                  <span className="sr-only"> (remove this filter)</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted" role="status">
          Showing {shown.length} of {entries.length} {entries.length === 1 ? "entry" : "entries"}
          {hidden > 0 && ` (${hidden} finished or retired hidden)`}.
        </p>
      </div>

      {shown.length === 0 ? (
        <p className={`${CARD} text-muted`}>Nothing matches these filters.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          {shown.map((entry) => (
            <li key={entry.path}>
              <Link
                prefetch={false}
                href={viewHref(entry.path)}
                className="flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-raised sm:flex-row sm:items-center sm:gap-4"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium break-words">{entry.title}</span>
                  <span className="text-xs break-all text-muted">{entry.path}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted sm:shrink-0">
                  <span>
                    {entry.project} ·{" "}
                    {entry.type === "plan" ? "plan" : `doc${entry.kind ? `, ${entry.kind}` : ""}`}
                  </span>
                  <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
                  <span className="whitespace-nowrap tabular-nums">
                    {formatDate(entry.type === "plan" ? entry.created : entry.updated)}
                    <span className="sr-only">
                      {entry.type === "plan" ? " (started)" : " (updated)"}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
