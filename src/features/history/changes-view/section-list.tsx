/**
 * @file The sections that changed, one disclosure each: what happened to the section, and the
 * lines that changed in it. Every title and line comes from a file and is shown as text, never as
 * markup. The disclosures work without a script.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { viewHref } from "@/lib/navigation/hrefs";

import { DiffTable } from "@/components/diff/diff-table";
import type { SectionChange } from "@/features/history/section-changes";

/** The word and the colour of the dot for each kind of change. */
const STATUS = {
  added: { label: "Added", dot: "bg-ok" },
  removed: { label: "Removed", dot: "bg-bad" },
  edited: { label: "Edited", dot: "bg-warn" },
  renamed: { label: "Renamed", dot: "bg-accent" },
} as const;

/**
 * How many lines were added and removed, for the eye and for a screen reader.
 * @param props - The component's props.
 * @param props.added - The lines added.
 * @param props.removed - The lines removed.
 * @returns The counts.
 */
const Counts = ({ added, removed }: { added: number; removed: number }): ReactElement => (
  <span className="flex shrink-0 gap-2 text-xs tabular-nums">
    <span className="text-ok">
      <span aria-hidden="true">+{added}</span>
      <span className="sr-only">
        {added} {added === 1 ? "line" : "lines"} added
      </span>
    </span>
    <span className="text-bad">
      <span aria-hidden="true">&minus;{removed}</span>
      <span className="sr-only">
        {removed} {removed === 1 ? "line" : "lines"} removed
      </span>
    </span>
  </span>
);

/**
 * Renders one changed section.
 * @param props - The component's props.
 * @param props.change - The change.
 * @param props.path - The file's path, for the link to the section in the document.
 * @param props.open - Whether the lines are shown until the reader closes them.
 * @returns The disclosure.
 */
const Section = ({
  change,
  path,
  open,
}: {
  change: SectionChange;
  path: string;
  open: boolean;
}): ReactElement => (
  <details
    open={open}
    className="overflow-hidden rounded-2xl border border-line bg-card shadow-card"
  >
    <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
      <span className="flex min-w-0 items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-xs">
          <span aria-hidden="true" className={`size-2 rounded-full ${STATUS[change.status].dot}`} />
          {STATUS[change.status].label}
        </span>
        <span className="min-w-0 font-medium break-words">{change.title}</span>
      </span>
      <Counts added={change.added} removed={change.removed} />
    </summary>
    <div className="flex flex-col gap-3 border-t border-line p-4">
      {change.previousTitle !== null && (
        <p className="text-sm text-muted">
          It was called <span className="text-foreground">{change.previousTitle}</span>.
        </p>
      )}
      {change.anchor !== null && change.status !== "removed" && (
        <Link
          prefetch={false}
          href={`${viewHref(path)}#${change.anchor}`}
          className="self-start py-1 text-sm text-accent hover:underline"
        >
          Open this section in the document
        </Link>
      )}
      {change.rows === null ? (
        <p role="status" className="text-sm text-muted">
          This section is too large to show line by line here.
        </p>
      ) : (
        <DiffTable rows={change.rows} layout="unified" />
      )}
    </div>
  </details>
);

/**
 * Renders the changed sections.
 * @param props - The component's props.
 * @param props.changes - The sections that changed, in order.
 * @param props.path - The file's path from the repository root.
 * @returns The list.
 * @example
 * <SectionList changes={comparison.changes} path={path} />
 */
export const SectionList = ({
  changes,
  path,
}: {
  changes: readonly SectionChange[];
  path: string;
}): ReactElement => (
  <ol className="flex flex-col gap-3">
    {changes.map((change, index) => (
      <li key={`${index}:${change.status}:${change.title}`}>
        <Section change={change} path={path} open={changes.length <= 3} />
      </li>
    ))}
  </ol>
);
