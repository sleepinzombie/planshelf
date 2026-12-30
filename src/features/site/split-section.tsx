/**
 * @file One step of the staircase the public home page is built on: a dark side of terminal output
 * and a light side with the same thing as Planshelf shows it. On a wide screen the dark side gets
 * narrower from one section to the next, and on a narrow one it is a band above the light side.
 */

import type { ReactElement, ReactNode } from "react";

import { RAW } from "./styles";

/** How much of the width the dark side takes, in percent. */
export type Split = 42 | 34 | 24 | 12;

// Written out, because Tailwind only finds classes it can read whole.
const COLUMNS: Readonly<Record<Split, string>> = {
  42: "lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)]",
  34: "lg:grid-cols-[minmax(0,34fr)_minmax(0,66fr)]",
  24: "lg:grid-cols-[minmax(0,24fr)_minmax(0,76fr)]",
  12: "lg:grid-cols-[minmax(0,12fr)_minmax(0,88fr)]",
};

/** One line of the dark side: its text, and how it is coloured. */
export type RawLine = { text: string; tone?: "command" | "dim" | "key" };

const TONES = { command: "text-white", dim: "text-[#5d6678]", key: "text-[#f0a37a]" } as const;

/**
 * Renders a section. The dark side is an illustration, so screen readers skip it.
 * @param props - The component's props.
 * @param props.split - The dark side's share of the width.
 * @param props.lines - The lines of the dark side.
 * @param props.id - The section's anchor, when the header links to it.
 * @param props.children - The light side.
 * @returns The section.
 * @example
 * <SplitSection split={42} lines={[{ text: "$ ls", tone: "command" }]}>...</SplitSection>
 */
export const SplitSection = ({
  split,
  lines,
  id,
  children,
}: {
  split: Split;
  lines: readonly RawLine[];
  id?: string;
  children: ReactNode;
}): ReactElement => (
  <section id={id} className={`grid grid-cols-1 ${COLUMNS[split]}`}>
    <div
      aria-hidden="true"
      className={`${RAW} overflow-hidden px-6 py-6 text-[13px] leading-7 whitespace-pre lg:py-26 lg:pr-0 lg:pl-14 lg:text-base`}
    >
      {lines.map((line, index) => (
        <div key={index} className={line.tone && TONES[line.tone]}>
          {line.text || " "}
        </div>
      ))}
    </div>
    <div className="bg-surface px-6 py-12 lg:py-26 lg:pr-16 lg:pl-18">{children}</div>
  </section>
);

/**
 * A section's heading and the sentence under it.
 * @param props - The component's props.
 * @param props.title - The heading.
 * @param props.children - The sentence.
 * @returns Both.
 */
export const SectionIntro = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}): ReactElement => (
  <>
    <h2 className="font-(family-name:--font-red-hat-display) text-[clamp(2rem,3.7vw,3.25rem)] leading-[1.05] font-extrabold tracking-[-0.04em] text-balance">
      {title}
    </h2>
    <p className="mt-4 max-w-[36rem] text-muted lg:text-xl">{children}</p>
  </>
);
