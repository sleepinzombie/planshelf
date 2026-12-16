/**
 * @file The digest at the top of a document: where it stands, at a glance. It shows the
 * document's Summary section and how far its task lists have got, overall and by section. All of
 * it comes from the file itself, so it needs no request and works on every device.
 */

import type { ReactElement } from "react";

import type { RenderedDigest } from "@/components/markdown/markdown";

import { ProgressBar } from "@/components/ui/progress-bar";

import { DigestDisclosure } from "./digest-disclosure";

/**
 * The share of tasks that are done, as a whole number of percent.
 * @param done - The ticked tasks.
 * @param open - The tasks that are not.
 * @returns A number from 0 to 100, or 0 when there are no tasks.
 */
const percent = (done: number, open: number): number =>
  done + open === 0 ? 0 : Math.round((done / (done + open)) * 100);

/**
 * A bar and a count for some tasks.
 * @param props - The component's props.
 * @param props.done - The ticked tasks.
 * @param props.open - The tasks that are not.
 * @param props.label - What the bar is about, for people who cannot see it.
 * @returns The bar and the count.
 */
const Progress = ({
  done,
  open,
  label,
}: {
  done: number;
  open: number;
  label: string;
}): ReactElement => (
  <span className="flex items-center gap-2">
    <ProgressBar value={done / (done + open)} label={label} className="w-20" />
    <span className="text-xs whitespace-nowrap text-muted tabular-nums">
      {done} of {done + open}
    </span>
  </span>
);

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
    <DigestDisclosure
      overview={
        <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span className="font-semibold">Digest</span>
          {total > 0 && (
            <span className="flex items-center gap-3">
              <span className="text-xs text-muted">
                {percent(digest.done, digest.open)}% of tasks done
              </span>
              <Progress done={digest.done} open={digest.open} label="Tasks done in the document" />
            </span>
          )}
        </span>
      }
    >
      {digest.summary ?? (summary !== "" && <p className="break-words">{summary}</p>)}
      {digest.sections.length > 0 && (
        <section aria-label="Progress by section">
          <h2 className="mb-2 text-xs font-medium tracking-wider text-muted uppercase">
            Progress by section
          </h2>
          <ul className="flex flex-col gap-1">
            {digest.sections.map((section) => (
              <li key={section.id} className="flex items-center justify-between gap-4">
                <a href={`#${section.id}`} className="min-w-0 py-1 break-words hover:text-accent">
                  {section.text}
                </a>
                <Progress
                  done={section.done}
                  open={section.open}
                  label={`Tasks done in ${section.text}`}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </DigestDisclosure>
  );
};
