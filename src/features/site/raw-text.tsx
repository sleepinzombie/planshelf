/**
 * @file The dark side of the opening section: a made-up plan as the Markdown it is written in. It
 * is an illustration, so screen readers skip it; the headline beside it carries the same words.
 */

import type { ReactElement, ReactNode } from "react";

import { RAW } from "./styles";

/**
 * A front matter line.
 * @param props - The component's props.
 * @param props.name - The field's name.
 * @param props.children - Its value.
 * @returns The line.
 */
const Field = ({ name, children }: { name: string; children: ReactNode }): ReactElement => (
  <>
    <span className="text-[#f0a37a]">{`${name}:`.padEnd(9)}</span>
    {children}
    {"\n"}
  </>
);

/**
 * Renders the raw side.
 * @returns The headline as a Markdown heading, and the start of a plan under it.
 */
export const RawText = (): ReactElement => (
  <div
    aria-hidden="true"
    className={`${RAW} overflow-hidden px-6 pt-28 pb-10 text-sm leading-7 whitespace-pre-wrap lg:pt-48 lg:pr-12 lg:pb-24 lg:pl-14 lg:text-base lg:whitespace-pre`}
  >
    <p className="mb-6 text-[clamp(1.875rem,4.2vw,3.75rem)] leading-[1.12] tracking-[-0.05em] whitespace-pre text-white">
      <span className="text-[#5d6678]"># </span>
      {"Your plans are\n  Markdown in\n  a repo."}
    </p>
    <span className="text-[#5d6678]">{"---\n"}</span>
    <Field name="title">Retry policy for webhooks</Field>
    <Field name="project">billing-service</Field>
    <Field name="status">active</Field>
    <Field name="created">2026-02-03</Field>
    <span className="text-[#5d6678]">{"---\n\n"}</span>
    {"Deliver every webhook **at least once**, without\n"}
    {"flooding a customer's endpoint while it is down.\n"}
    {"> [!NOTE]\n> A customer can pause deliveries."}
  </div>
);
