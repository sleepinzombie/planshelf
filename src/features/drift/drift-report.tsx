/**
 * @file The drift page's content: every place where the index file and the files disagree, and
 * every file with a status nobody knows, grouped by kind. The app only reports these; the files
 * are the source of truth and are never changed from here.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { INDEX_PATH } from "@/lib/catalog/index-file";
import { viewHref } from "@/lib/navigation/hrefs";
import type { DriftGroup } from "./drift";

import { CARD } from "@/components/ui/styles";
import { PageHeader } from "@/components/ui/page-header";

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
    <PageHeader title="Drift warnings">
      Places where {INDEX_PATH} and the files disagree, and files with a status a plan or doc cannot
      have. These are the same checks the repository&apos;s own tooling makes. Nothing here is
      changed by Planshelf.
    </PageHeader>

    {noIndex && (
      <p role="status" className={`${CARD} text-muted`}>
        The repository has no {INDEX_PATH}, so none of its entries has a row.
      </p>
    )}

    {!noIndex && groups.length === 0 && (
      <p role="status" className={`${CARD} text-muted`}>
        Every entry has a known status, and {INDEX_PATH} agrees with the files.
      </p>
    )}

    {groups.map((group) => (
      <section
        key={group.kind}
        aria-labelledby={`drift-${group.kind}`}
        className={`${CARD} flex flex-col gap-2`}
      >
        <h2 id={`drift-${group.kind}`} className="text-base font-semibold tracking-tight">
          {group.title} ({group.items.length})
        </h2>
        <p className="text-sm text-muted">{group.fix}</p>
        <ul className="flex flex-col divide-y divide-line text-sm break-words">
          {group.items.map((item) => (
            <li key={`${item.path}:${item.message}`} className="flex gap-2.5 py-2.5 first:pt-0">
              <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-warn" />
              <span className="min-w-0">
                {item.message}
                {item.exists && (
                  <>
                    {" "}
                    <Link
                      prefetch={false}
                      href={viewHref(item.path)}
                      className="inline-block py-1 text-accent hover:underline sm:py-0"
                    >
                      Open
                    </Link>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);
