/**
 * @file The digest in a document's side panel: where it stands, at a glance. How far its task lists have
 * got is always in view, and pressing it opens the document's Summary section and the progress of
 * each section. All of it comes from the file itself, so it needs no request and works on every
 * device.
 */

import { ChevronRight } from "lucide-react";
import type { ReactElement } from "react";

import type { RenderedDigest } from "@/components/markdown/markdown";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";

import { PANEL_HEADING } from "@/components/ui/styles";

/**
 * The share of tasks that are done, as a whole number of percent.
 * @param done - The ticked tasks.
 * @param open - The tasks that are not.
 * @returns A number from 0 to 100, or 0 when there are no tasks.
 */
const percent = (done: number, open: number): number =>
  done + open === 0 ? 0 : Math.round((done / (done + open)) * 100);

/**
 * Renders the digest.
 * @param props - The component's props.
 * @param props.digest - What the digest shows.
 * @param props.summary - The entry's summary as plain text, shown when the document has no Summary
 * section of its own, such as one that only has a `summary` field in its front matter.
 * @returns The digest, or nothing when the document has no summary and no task.
 * @example
 * <DocumentDigest digest={renderMarkdown(text).digest} summary={entry.summary} />
 */
export const DocumentDigest = ({
  digest,
  summary = "",
}: {
  digest: RenderedDigest;
  summary?: string;
}): ReactElement | null => {
  const total = digest.done + digest.open;
  if (digest.summary === null && summary === "" && total === 0) {
    return null;
  }
  return (
    <details className="group/digest">
      <summary className="flex cursor-pointer list-none flex-col gap-2 [&::-webkit-details-marker]:hidden">
        <span className={`${PANEL_HEADING} flex items-center justify-between`}>
          Digest
          <Icon
            icon={ChevronRight}
            className="size-4 transition-transform group-open/digest:rotate-90"
          />
        </span>
        {total > 0 && (
          <>
            <ProgressBar
              value={digest.done / total}
              label="Tasks done in the document"
              className="w-full"
            />
            <span className="flex justify-between gap-3 tabular-nums">
              <span>{percent(digest.done, digest.open)}% of tasks done</span>
              <span className="text-muted">
                {digest.done} of {total}
              </span>
            </span>
          </>
        )}
      </summary>
      <div className="markdown-compact flex flex-col gap-4 pt-3">
        {digest.summary ?? (summary !== "" && <p className="break-words">{summary}</p>)}
        {digest.sections.length > 0 && (
          <section aria-label="Progress by section">
            <ul className="flex flex-col gap-1.5">
              {digest.sections.map(({ id, text, done, open }) => (
                <li key={id} className="flex items-center justify-between gap-3">
                  <a href={`#${id}`} className="min-w-0 py-1 break-words hover:underline xl:py-0">
                    {text}
                  </a>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted tabular-nums">
                    <ProgressBar
                      value={done / (done + open)}
                      label={`Tasks done in ${text}`}
                      className="w-10"
                    />
                    {done} of {done + open}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </details>
  );
};
