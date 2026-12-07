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
  sortForList,
  type Filters,
} from "@/lib/plans/filters";
import { DOC_KINDS, DOC_ORDER, PLAN_ORDER, type Entry } from "@/lib/plans/entries";
import { viewHref } from "@/lib/plans/routes";

import { StatusBadge } from "./status-badge";

const SELECT =
  "rounded-md border border-zinc-300 bg-transparent px-2 py-2 text-base sm:py-1 sm:text-sm dark:border-zinc-700";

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
    <span className="font-medium">{label}</span>
    <select name={name} defaultValue={value} className={SELECT}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.text}
        </option>
      ))}
    </select>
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
  // The table's scroll box is `relative` so the visually hidden text in its cells is clipped with
  // it. Without that, such text is placed against the page and widens it on a phone.
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">List</h1>

      <form method="get" action="/entries" className="flex flex-wrap items-end gap-4">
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
        <button type="submit" className="rounded-md border px-4 py-2 text-sm sm:py-1.5">
          Apply
        </button>
        <Link
          prefetch={false}
          href="/entries"
          className="py-2 text-sm underline-offset-2 hover:underline sm:py-1.5"
        >
          Reset
        </Link>
      </form>

      <p className="text-sm text-zinc-600 dark:text-zinc-400" role="status">
        Showing {shown.length} of {entries.length} {entries.length === 1 ? "entry" : "entries"}
        {hidden > 0 && ` (${hidden} finished or retired hidden)`}.
      </p>

      {shown.length === 0 ? (
        <p>Nothing matches these filters.</p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Plans and docs</caption>
            <thead>
              <tr className="border-b border-zinc-300 text-left dark:border-zinc-700">
                <th scope="col" className="px-3 py-2 font-semibold">
                  Title
                </th>
                <th scope="col" className="hidden px-3 py-2 font-semibold sm:table-cell">
                  Project
                </th>
                <th scope="col" className="hidden px-3 py-2 font-semibold sm:table-cell">
                  Type
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Date
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((entry) => (
                <tr key={entry.path} className="border-b border-zinc-200 dark:border-zinc-800">
                  <td className="px-3 py-2">
                    <Link
                      prefetch={false}
                      href={viewHref(entry.path)}
                      className="font-medium underline-offset-2 hover:underline"
                    >
                      {entry.title}
                    </Link>
                    <div className="text-xs break-all text-zinc-500">{entry.path}</div>
                    <div className="text-xs text-zinc-500 sm:hidden">
                      {entry.type === "plan" ? "plan" : `doc${entry.kind ? `, ${entry.kind}` : ""}`}
                    </div>
                  </td>
                  <td className="hidden px-3 py-2 sm:table-cell">{entry.project}</td>
                  <td className="hidden px-3 py-2 sm:table-cell">
                    {entry.type === "plan" ? "plan" : `doc${entry.kind ? `, ${entry.kind}` : ""}`}
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge status={entry.status} known={hasKnownStatus(entry)} />
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {entry.type === "plan" ? entry.created : entry.updated}
                    <span className="sr-only">
                      {entry.type === "plan" ? " (started)" : " (updated)"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
