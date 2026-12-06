/**
 * @file The dashboard: each project with how many entries it has in each status, and what needs
 * attention. Every count is a link to the list filtered to exactly those entries, so every entry
 * can be reached from here.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { listHref, ALL_STATUSES } from "@/lib/plans/filters";
import { attentionItems, summarise, STATUS_COLUMNS } from "@/lib/plans/summary";
import type { Catalog } from "@/lib/plans/catalog";

/**
 * One cell of the table: a count that links to the list, or a dash when there is nothing to show.
 * @param props - The component's props.
 * @param props.count - How many entries.
 * @param props.href - Where the list of those entries is.
 * @returns The cell.
 */
const Count = ({ count, href }: { count: number; href: string }): ReactElement => (
  <td className="px-3 py-2 text-right tabular-nums">
    {count > 0 ? (
      <Link prefetch={false} href={href} className="underline-offset-2 hover:underline">
        {count}
      </Link>
    ) : (
      <span className="text-zinc-400 dark:text-zinc-600" aria-label="none">
        -
      </span>
    )}
  </td>
);

/**
 * Renders the dashboard for a catalog.
 * @param props - The component's props.
 * @param props.catalog - What was read from the repository.
 * @returns The dashboard.
 * @example
 * <Dashboard catalog={result.catalog} />
 */
export const Dashboard = ({ catalog }: { catalog: Catalog }): ReactElement => {
  const projects = summarise(catalog.entries);
  const attention = attentionItems(catalog);
  const totals = catalog.entries.length;
  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Plans and docs</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {totals} {totals === 1 ? "entry" : "entries"} in {projects.length}{" "}
          {projects.length === 1 ? "project" : "projects"}, read at commit{" "}
          <code>{catalog.sha.slice(0, 7)}</code>.
        </p>
      </header>

      {projects.length === 0 ? (
        <p>No plans or docs were found in the repository.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Entries per project and status</caption>
            <thead>
              <tr className="border-b border-zinc-300 text-left dark:border-zinc-700">
                <th scope="col" className="px-3 py-2 font-semibold">
                  Project
                </th>
                {STATUS_COLUMNS.map((status) => (
                  <th key={status} scope="col" className="px-3 py-2 text-right font-semibold">
                    {status}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  other
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  total
                </th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.project} className="border-b border-zinc-200 dark:border-zinc-800">
                  <th scope="row" className="px-3 py-2 text-left font-medium">
                    <Link
                      prefetch={false}
                      href={listHref({ project: project.project })}
                      className="hover:underline"
                    >
                      {project.project}
                    </Link>
                  </th>
                  {STATUS_COLUMNS.map((status) => (
                    <Count
                      key={status}
                      count={project.counts[status] ?? 0}
                      href={listHref({ project: project.project, status })}
                    />
                  ))}
                  <Count
                    count={project.other}
                    href={listHref({ project: project.project, status: ALL_STATUSES })}
                  />
                  <Count
                    count={project.total}
                    href={listHref({ project: project.project, status: ALL_STATUSES })}
                  />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section aria-labelledby="attention">
        <h2 id="attention" className="text-lg font-semibold">
          Needs attention
        </h2>
        {attention.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Every entry has a known status, and INDEX.md agrees with the files.
          </p>
        ) : (
          <ul className="mt-2 list-disc space-y-1 pl-6 text-sm">
            {attention.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
        {attention.length > 0 && (
          <p className="mt-2 text-sm">
            <Link prefetch={false} href="/drift" className="underline underline-offset-2">
              See them grouped, with how to fix each
            </Link>
          </p>
        )}
      </section>
    </div>
  );
};
