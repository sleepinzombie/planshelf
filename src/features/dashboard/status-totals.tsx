/**
 * @file How many entries have each status across every project, which also says what the colours in the
 * projects' bars mean.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { STATUS_COLOURS, UNKNOWN_STATUS_COLOUR } from "@/components/ui/status-colours";
import { SECTION_TITLE } from "@/components/ui/styles";
import { STATUS_COLUMNS, type ProjectSummary } from "@/lib/catalog/summary";
import { listHref } from "@/lib/navigation/hrefs";

/**
 * Renders a row for each status that has entries. Entries with a status nobody knows are counted
 * last, and lead to the page that lists them.
 * @param props - The component's props.
 * @param props.projects - Every project's counts.
 * @returns The panel.
 * @example
 * <StatusTotals projects={summarise(catalog.entries)} />
 */
export const StatusTotals = ({
  projects,
}: {
  projects: readonly ProjectSummary[];
}): ReactElement => {
  const rows = [
    ...STATUS_COLUMNS.map((status) => ({
      label: status,
      href: listHref({ status }),
      dot: (STATUS_COLOURS[status] ?? UNKNOWN_STATUS_COLOUR).dot,
      count: projects.reduce((sum, project) => sum + (project.counts[status] ?? 0), 0),
    })),
    {
      label: "unknown",
      href: "/drift",
      dot: UNKNOWN_STATUS_COLOUR.dot,
      count: projects.reduce((sum, project) => sum + project.other, 0),
    },
  ].filter((row) => row.count > 0);
  return (
    <section aria-labelledby="statuses" className="flex flex-col gap-1">
      <h2 id="statuses" className={SECTION_TITLE}>
        Statuses
      </h2>
      <ul className="text-sm">
        {rows.map(({ label, href, dot, count }) => (
          <li key={label}>
            <Link
              prefetch={false}
              href={href}
              className="-mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-raised"
            >
              <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
              <span className="capitalize">{label}</span>
              <span className="ml-auto text-muted tabular-nums">{count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
