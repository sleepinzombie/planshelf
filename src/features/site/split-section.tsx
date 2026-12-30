/**
 * @file One step of the staircase the public home page is built on: a dark panel of terminal output
 * beside a light panel with the same thing as Planshelf shows it. On a wide screen the dark panel
 * gets narrower from one section to the next, and on a narrow one it sits above the light one.
 */

import type { ReactElement, ReactNode } from "react";

import { DISPLAY } from "./styles";

/** How much of the width the terminal takes, in percent. */
export type Split = 40 | 31 | 22 | 13;

// Written out, because Tailwind only finds classes it can read whole.
const COLUMNS: Readonly<Record<Split, string>> = {
  40: "lg:grid-cols-[minmax(0,40fr)_minmax(0,60fr)]",
  31: "lg:grid-cols-[minmax(0,31fr)_minmax(0,69fr)]",
  22: "lg:grid-cols-[minmax(0,22fr)_minmax(0,78fr)]",
  13: "lg:grid-cols-[minmax(0,13fr)_minmax(0,87fr)]",
};

/** One line of the terminal: its text, and how it is coloured. */
export type RawLine = { text: string; tone?: "command" | "dim" | "key" };

const TONES = { command: "text-white", dim: "text-[#5f677a]", key: "text-[#f6a77c]" } as const;

/**
 * Renders a section. The terminal is an illustration, so screen readers skip it.
 * @param props - The component's props.
 * @param props.split - The terminal's share of the width.
 * @param props.lines - The terminal's lines.
 * @param props.id - The section's anchor, when the header links to it.
 * @param props.label - The small word over the heading.
 * @param props.title - The heading.
 * @param props.summary - The sentence under it.
 * @param props.children - What Planshelf shows.
 * @returns The section.
 * @example
 * <SplitSection split={40} lines={[{ text: "$ ls" }]} label="Overview" title="..." summary="...">...</SplitSection>
 */
export const SplitSection = ({
  split,
  lines,
  id,
  label,
  title,
  summary,
  children,
}: {
  split: Split;
  lines: readonly RawLine[];
  id?: string;
  label: string;
  title: string;
  summary: ReactNode;
  children: ReactNode;
}): ReactElement => (
  <section id={id} className={`grid scroll-mt-4 grid-cols-1 gap-2 lg:gap-3 ${COLUMNS[split]}`}>
    <div
      aria-hidden="true"
      className="site-terminal overflow-hidden rounded-3xl border border-white/8 px-6 py-6 font-mono text-[13px] leading-7 whitespace-pre text-[#aeb5c6] lg:py-14"
    >
      {/* Six whole lines where the panel sits above the other one, so it stays short. */}
      <div className="overflow-hidden max-lg:max-h-42">
        {lines.map((line, index) => (
          <div key={index} className={line.tone && TONES[line.tone]}>
            {line.text || " "}
          </div>
        ))}
      </div>
    </div>
    <div className="site-panel overflow-hidden rounded-3xl px-5 py-10 text-foreground lg:px-16 lg:py-15">
      <p className="mb-3 font-mono text-xs font-medium text-accent">{label}</p>
      <h2 className={`${DISPLAY} text-[clamp(1.875rem,3.4vw,2.75rem)] leading-[1.06]`}>{title}</h2>
      <p className="mt-3 max-w-[36rem] text-muted lg:text-lg">{summary}</p>
      <div className="mt-8">{children}</div>
    </div>
  </section>
);
