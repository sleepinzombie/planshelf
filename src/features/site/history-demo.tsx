/**
 * @file The section about history: what `git log` prints, and the versions of a plan with the
 * app's comparison of two of them.
 */

import type { ReactElement } from "react";

import { DiffTable } from "@/components/diff/diff-table";

import { DIFF_ROWS, VERSIONS } from "./samples";
import { SplitSection, type RawLine } from "./split-section";
import { CARD_LIGHT } from "./styles";

const LOG: readonly RawLine[] = [
  { text: "$ git log -p", tone: "command" },
  { text: "" },
  { text: "commit e41b7d9", tone: "key" },
  { text: "-Retry for up to a week" },
  { text: "+Stop after a day" },
  { text: "" },
  { text: "commit 9d2c6f8", tone: "key" },
  { text: "+Deliveries can pause" },
  { text: "" },
  { text: "commit 51a0c3e", tone: "key" },
  { text: "+# Retry policy" },
  { text: ":", tone: "dim" },
];

/**
 * Renders the section.
 * @returns The section.
 */
export const HistoryDemo = (): ReactElement => (
  <SplitSection
    split={22}
    lines={LOG}
    label="History"
    title="History you can follow."
    summary="Read any earlier version as it was, or compare two and see what was decided."
  >
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[17rem_minmax(0,1fr)]">
      <ol className={`${CARD_LIGHT} px-6 py-5`}>
        {VERSIONS.map((version, index) => (
          <li key={version.message} className="relative pb-4 pl-6 last:pb-0">
            <span
              aria-hidden="true"
              className={`absolute top-1.5 left-0 size-2.5 rounded-full border-2 ${
                index === 0 ? "border-accent bg-accent" : "border-muted/50"
              }`}
            />
            <p className="text-sm font-medium">{version.message}</p>
            <p className="text-xs text-muted">{version.date}</p>
          </li>
        ))}
      </ol>
      <div className={`${CARD_LIGHT} self-start p-2.5`}>
        <DiffTable rows={DIFF_ROWS} layout="unified" />
      </div>
    </div>
  </SplitSection>
);
