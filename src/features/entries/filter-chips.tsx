/**
 * @file The filters that are set, as chips. Each one leads to the list without that filter, so it
 * removes exactly one.
 */

import type { ReactElement } from "react";

import { Chip } from "@/components/ui/chip";

import type { FilterChip } from "./list-view";

/**
 * Renders the chips, or nothing when no filter is set.
 * @param props - The component's props.
 * @param props.chips - The filters that are set.
 * @returns The list of chips, or null.
 * @example
 * <FilterChips chips={view.chips} />
 */
export const FilterChips = ({ chips }: { chips: readonly FilterChip[] }): ReactElement | null =>
  chips.length === 0 ? null : (
    <ul aria-label="Filters that are set" className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li key={chip.label}>
          <Chip href={chip.without}>
            {chip.label}
            <span aria-hidden="true">×</span>
            <span className="sr-only"> (remove this filter)</span>
          </Chip>
        </li>
      ))}
    </ul>
  );
