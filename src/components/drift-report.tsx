/**
 * @file The drift page's content: every place where the index file and the files disagree, and
 * every file with a status nobody knows, grouped by kind. The app only reports these; the files
 * are the source of truth and are never changed from here.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { INDEX_PATH } from "@/lib/plans/index-file";
import { viewHref } from "@/lib/plans/routes";
import type { DriftGroup } from "@/lib/plans/summary";

/**
 * Renders the problems found.
 * @param props - The component's props.
 * @param props.noIndex - Whether the repository has entries but no index file.
 * @param props.groups - The problems, grouped by kind. Empty when everything is in order.
 * @returns The page content.
 * @example
 * <DriftReport {...driftReport(catalog)} />
 */
export const DriftReport = ({
  noIndex,
  groups,
}: {
  noIndex: boolean;
  groups: readonly DriftGroup[];
}): ReactElement => (
  <div className="flex flex-col gap-6">
    <h1 className="text-2xl font-semibold tracking-tight">Drift warnings</h1>
    <p className="max-w-prose text-sm text-zinc-600 dark:text-zinc-400">
      Places where {INDEX_PATH} and the files disagree, and files with a status a plan or doc cannot
      have. These are the same checks the repository&apos;s own tooling makes. Nothing here is
      changed by Planshelf.
    </p>

    {noIndex && (
      <p role="status">The repository has no {INDEX_PATH}, so none of its entries has a row.</p>
    )}

    {!noIndex && groups.length === 0 && (
      <p role="status">Every entry has a known status, and {INDEX_PATH} agrees with the files.</p>
    )}

    {groups.map((group) => (
      <section key={group.kind} aria-labelledby={`drift-${group.kind}`}>
        <h2 id={`drift-${group.kind}`} className="text-lg font-semibold">
          {group.title} ({group.items.length})
        </h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{group.fix}</p>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-sm break-words">
          {group.items.map((item) => (
            <li key={`${item.path}:${item.message}`}>
              {item.message}
              {item.exists && (
                <>
                  {" "}
                  <Link
                    prefetch={false}
                    href={viewHref(item.path)}
                    className="inline-block py-1 underline underline-offset-2 sm:py-0"
                  >
                    Open
                  </Link>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);
