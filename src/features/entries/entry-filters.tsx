/**
 * @file The drop-downs that narrow and order the list. A choice applies as soon as it is made: it is
 * shown at once with `useOptimistic`, and the page is asked for in a transition behind it, so the list
 * stays on the screen until the new one is there. The address has only the filters that are set.
 *
 * Without a script it is an ordinary GET form with a button.
 */

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactElement } from "react";

import { SelectField } from "@/components/ui/select-field";
import { BUTTON } from "@/components/ui/styles";
import { NEWEST_FIRST, listHref } from "@/lib/navigation/hrefs";

import type { Filters } from "./filters";
import { PendingMark } from "./pending-mark";

/** One drop-down: the query parameter it sets, its name and its choices. */
type Choice = {
  name: "project" | "type" | "kind" | "sort";
  label: string;
  options: readonly (readonly [value: string, text: string])[];
};

/**
 * Lists the drop-downs. A project or kind in the address that does not exist is offered as well, so
 * the reader sees what is narrowing the list to nothing.
 * @param filters - The filters that are set.
 * @param projects - The projects to offer.
 * @param kinds - The kinds to offer.
 * @returns The drop-downs, in the order to show them.
 */
const choicesFor = (
  filters: Filters,
  projects: readonly string[],
  kinds: readonly string[],
): Choice[] => {
  /**
   * Makes a choice of each value, with the one that is set among them.
   * @param values - The values to offer.
   * @param chosen - The value that is set, or an empty text.
   * @returns The choices.
   */
  const each = (values: readonly string[], chosen: string) =>
    [...values, ...(chosen === "" || values.includes(chosen) ? [] : [chosen])].map(
      (value) => [value, value] as const,
    );
  return [
    {
      name: "project",
      label: "Project",
      options: [["", "All projects"], ...each(projects, filters.project)],
    },
    {
      name: "type",
      label: "Type",
      options: [
        ["", "Plans and docs"],
        ["plan", "Plans"],
        ["doc", "Docs"],
      ],
    },
    { name: "kind", label: "Kind", options: [["", "All kinds"], ...each(kinds, filters.kind)] },
    {
      name: "sort",
      label: "Order",
      options: [
        ["", "Group by project"],
        [NEWEST_FIRST, "Newest first"],
      ],
    },
  ];
};

/**
 * Renders the drop-downs, and a link that clears them when one narrows the list.
 * @param props - The component's props.
 * @param props.filters - The filters from the query string.
 * @param props.projects - The projects to offer.
 * @param props.kinds - The kinds of doc to offer.
 * @returns The form.
 * @example
 * <EntryFilters filters={filters} projects={view.projects} kinds={view.kinds} />
 */
export const EntryFilters = ({
  filters,
  projects,
  kinds,
}: {
  filters: Filters;
  projects: readonly string[];
  kinds: readonly string[];
}): ReactElement => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [chosen, choose] = useOptimistic(filters);
  const { status, sort } = chosen;
  const narrowed = chosen.project !== "" || chosen.type !== "" || chosen.kind !== "";

  /**
   * Shows a choice and asks for the list with it.
   * @param change - The filter that was changed.
   */
  const apply = (change: Partial<Filters>): void => {
    const next = { ...chosen, ...change };
    startTransition(() => {
      choose(next);
      router.push(listHref(next), { scroll: false });
    });
  };

  return (
    <form
      method="get"
      action="/entries"
      aria-label="Filters"
      aria-busy={pending}
      className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap"
    >
      {status !== "" && <input type="hidden" name="status" value={status} />}
      {choicesFor(chosen, projects, kinds).map(({ name, label, options }) => (
        <SelectField
          key={name}
          name={name}
          aria-label={label}
          value={chosen[name]}
          onChange={(event) => apply({ [name]: event.currentTarget.value })}
          className={
            chosen[name] === ""
              ? "rounded-full! text-muted sm:max-w-52"
              : "rounded-full! border-foreground/40 font-medium sm:max-w-52"
          }
        >
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </SelectField>
      ))}
      {narrowed && (
        <Link
          prefetch={false}
          href={listHref({ status, sort })}
          scroll={false}
          className="justify-self-start rounded-full px-2 py-2 text-sm text-accent hover:underline sm:py-1.5"
        >
          Clear filters
          <PendingMark />
        </Link>
      )}
      <noscript>
        <button type="submit" className={BUTTON}>
          Apply
        </button>
      </noscript>
    </form>
  );
};
