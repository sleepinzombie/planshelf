/**
 * @file The section about search: what a search through the files prints, and the rows the app's
 * command palette shows for the same word.
 */

import type { ReactElement } from "react";

import { PaletteRow } from "@/components/shell/command-palette/palette-row";

import { SEARCH_QUERY, SEARCH_RESULTS } from "./samples";
import { SplitSection, type RawLine } from "./split-section";
import { CARD_LIGHT } from "./styles";

const MATCHES: readonly RawLine[] = [
  { text: "$ grep -ri retry .", tone: "command" },
  { text: "" },
  { text: "./docs/billing-service/webhook-delivery.md" },
  { text: "./docs/billing-service/webhook-delivery.md" },
  { text: "./INDEX.md:| active | [Retry policy for" },
  { text: "./INDEX.md:| current | [Webhook delivery" },
  { text: "./plans/billing-service/2026-02-03-webho" },
  { text: "./plans/billing-service/2026-02-03-webho" },
  { text: "./plans/billing-service/2026-02-03-webho" },
  { text: "./plans/mobile-app/2026-02-05-offline-sy" },
  { text: "./plans/mobile-app/2026-02-05-offline-sy" },
  { text: "... 31 more", tone: "dim" },
];

/**
 * Renders the section.
 * @returns The section.
 */
export const SearchDemo = (): ReactElement => (
  <SplitSection
    split={31}
    lines={MATCHES}
    label="Search"
    title="Search that knows a plan from a stray line."
    summary={
      <>
        <span className="max-lg:hidden">Press ⌘K, type</span>
        <span className="lg:hidden">Type</span> a word and get each document once, with its status
        and the sentence that matched.
      </>
    }
  >
    <div className={`${CARD_LIGHT} max-w-[47rem] overflow-hidden`}>
      <p className="border-b border-line px-5 py-4">{SEARCH_QUERY}</p>
      <ul className="p-2">
        {SEARCH_RESULTS.map((row, index) => (
          <li
            key={row.entry.title}
            className={`rounded-xl px-3 py-2.5 ${index === 0 ? "bg-accent-soft" : ""}`}
          >
            <PaletteRow content={row} />
          </li>
        ))}
      </ul>
    </div>
  </SplitSection>
);
