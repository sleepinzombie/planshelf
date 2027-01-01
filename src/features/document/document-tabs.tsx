/**
 * @file The tabs that lead to a document's other pages: reading it, its log, what changed in it, its
 * history, editing it, and the file on GitHub. Every page about a document shows the same ones.
 *
 * They are ordinary links that the page renders at its top. On a wide screen the stylesheet places
 * them in the header, which belongs to the layout and does not know the document, and the
 * breadcrumbs there make room when it sees `data-document-tabs`. The negative margin lifts them over
 * the page's padding into the header, and they are sticky as the header is, not fixed to the window.
 * Fixed ones would stay behind when the browser lets the page be pulled past its top.
 */

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";

import { Icon } from "@/components/ui/icon";
import { Tooltip } from "@/components/ui/tooltip/tooltip";
import { README_PATH } from "@/lib/catalog/entries";
import {
  changesHref,
  CONVENTIONS_HREF,
  editHref,
  historyHref,
  logHref,
  viewHref,
} from "@/lib/navigation/hrefs";

const TAB =
  "rounded-full px-3 py-2 text-sm whitespace-nowrap transition-colors lg:px-2.5 lg:py-1 lg:text-[13px]";
const TAB_IDLE = `${TAB} text-muted hover:text-foreground`;
const TAB_CURRENT = `${TAB} bg-foreground font-medium text-surface`;

/** The pages of a document that can be the one being shown. */
export type DocumentPage = "read" | "log" | "changes" | "history";

/**
 * Renders the tabs.
 * @param props - The component's props.
 * @param props.path - The file's path from the repository root.
 * @param props.githubUrl - Where the file is on GitHub.
 * @param props.current - The page being shown. Left out on a page that is none of the tabs, such as
 * an earlier version or a comparison.
 * @param props.log - Whether the document has a log to show.
 * @param props.editable - Whether the document can be edited here.
 * @returns The tabs.
 * @example
 * <DocumentTabs path={path} githubUrl={url} current="read" log editable />
 */
export const DocumentTabs = ({
  path,
  githubUrl,
  current,
  log = false,
  editable = false,
}: {
  path: string;
  githubUrl: string;
  current?: DocumentPage;
  log?: boolean;
  editable?: boolean;
}): ReactElement => {
  const tabs = [
    { page: "read", label: "Read", href: path === README_PATH ? CONVENTIONS_HREF : viewHref(path) },
    ...(log ? [{ page: "log", label: "Log", href: logHref(path) }] : []),
    { page: "changes", label: "Changes", href: changesHref(path) },
    { page: "history", label: "History", href: historyHref(path) },
    ...(editable ? [{ page: "edit", label: "Edit", href: editHref(path) }] : []),
  ];
  return (
    <nav
      data-document-tabs
      aria-label="This document"
      className="mb-6 flex items-center gap-1 lg:sticky lg:top-2 lg:z-30 lg:-mt-20 lg:mr-3 lg:mb-8 lg:ml-auto lg:h-12 lg:w-fit"
    >
      <div className="flex min-w-0 overflow-x-auto rounded-full bg-raised p-0.5 lg:bg-transparent">
        {tabs.map(({ page, label, href }) =>
          page === current ? (
            <span key={page} aria-current="page" className={TAB_CURRENT}>
              {label}
            </span>
          ) : (
            <Link key={page} prefetch={false} href={href} className={TAB_IDLE}>
              {label}
            </Link>
          ),
        )}
      </div>
      <Tooltip label="View on GitHub" side="bottom">
        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label="View on GitHub"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-raised hover:text-foreground lg:size-8"
        >
          <Icon icon={ArrowUpRight} />
        </a>
      </Tooltip>
    </nav>
  );
};
