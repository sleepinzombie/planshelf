/**
 * @file The section about history: what `git log` prints, and the versions of a plan with the
 * app's comparison of two of them.
 */

import type { ReactElement } from "react";

import { DiffTable } from "@/components/diff/diff-table";

import { DIFF_ROWS, VERSIONS } from "./samples";
import { SectionIntro, SplitSection, type RawLine } from "./split-section";

const LOG: readonly RawLine[] = [
  { text: "$ git log -p", tone: "command" },
  { text: "" },
  { text: "commit e41b7d9", tone: "key" },
  { text: "-Retry for up to a week" },
  { text: "+Stop after a day" },
  { text: ":", tone: "dim" },
];

/**
 * Renders the section.
 * @returns The section.
 */
export const HistoryDemo = (): ReactElement => (
  <SplitSection split={24} lines={LOG}>
    <SectionIntro title="History you can follow.">
      Read any earlier version as it was, or compare two and see what was decided.
    </SectionIntro>
    <div className="mt-7 grid grid-cols-1 gap-6 xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-12">
      <ol className="ml-1.5 border-l-2 border-line">
        {VERSIONS.map((version, index) => (
          <li key={version.message} className="relative pb-5 pl-6 last:pb-0">
            <span
              aria-hidden="true"
              className={`absolute top-1.5 -left-[7px] size-3 rounded-full border-2 ${
                index === 0 ? "border-accent bg-accent" : "border-muted/40 bg-surface"
              }`}
            />
            <p className="font-medium">{version.message}</p>
            <p className="text-sm text-muted">{version.date}</p>
          </li>
        ))}
      </ol>
      <div className="self-start">
        <DiffTable rows={DIFF_ROWS} layout="unified" />
      </div>
    </div>
  </SplitSection>
);
