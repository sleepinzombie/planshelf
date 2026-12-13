/**
 * @file The form that narrows the list. It is an ordinary GET form, so it works without any
 * script and every filtered view has its own address.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { DOC_KINDS } from "@/lib/catalog/entries";
import { DOC_ORDER, PLAN_ORDER } from "@/lib/catalog/statuses";
import { ALL_STATUSES } from "@/lib/navigation/hrefs";
import { BUTTON, BUTTON_PRIMARY, CARD } from "@/components/ui/styles";
import { SelectField } from "@/components/ui/select-field";

import type { Filters } from "./filters";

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
 * Renders the filter form.
 * @param props - The component's props.
 * @param props.filters - The filters from the query string, which are selected.
 * @param props.projects - The projects to offer.
 * @param props.unusual - Statuses the files use that no plan or doc can have, which are offered too.
 * @returns The form.
 * @example
 * <EntryFilters filters={filters} projects={view.projects} unusual={view.unusual} />
 */
export const EntryFilters = ({
  filters,
  projects,
  unusual,
}: {
  filters: Filters;
  projects: readonly string[];
  unusual: readonly string[];
}): ReactElement => (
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
);
