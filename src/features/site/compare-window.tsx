/**
 * @file The window of the opening section: a made-up plan as the Markdown it is written in, beside
 * the page it reads as. The rendered side is drawn here, because it is dark and the app's Markdown
 * component takes its colours from the whole page's scheme.
 */

import type { ReactElement } from "react";

type Line = { text: string; tone?: "key" | "dim" | "heading" };

const TONES = { key: "text-[#f0a37a]", dim: "text-[#5f677a]", heading: "text-[#8b8fff]" } as const;

const SOURCE: readonly Line[] = [
  { text: "---", tone: "dim" },
  { text: "title: Retry policy for webhooks", tone: "key" },
  { text: "status: active", tone: "key" },
  { text: "repos: [acme/worker]", tone: "key" },
  { text: "---", tone: "dim" },
  { text: "" },
  { text: "## Goal", tone: "heading" },
  { text: "Deliver every webhook **at least once**," },
  { text: "without flooding a customer's endpoint." },
  { text: "" },
  { text: "> [!NOTE]", tone: "dim" },
  { text: "> A customer can pause deliveries.", tone: "dim" },
  { text: "" },
  { text: "## Approach", tone: "heading" },
  { text: "- [x] Back off exponentially" },
  { text: "- [ ] Stop after a day" },
];

/**
 * One line of the source, with its number. A front matter line colours only its name.
 * @param props - The component's props.
 * @param props.line - The line.
 * @param props.number - Its number.
 * @returns The line.
 */
const SourceLine = ({ line, number }: { line: Line; number: number }): ReactElement => {
  const colon = line.tone === "key" ? line.text.indexOf(":") + 1 : line.text.length;
  return (
    <div className="flex gap-4 whitespace-pre">
      <span className="w-5 shrink-0 text-right text-white/20">{number}</span>
      <span>
        <span className={line.tone && TONES[line.tone]}>{line.text.slice(0, colon)}</span>
        {line.text.slice(colon)}
      </span>
    </div>
  );
};

/**
 * A task of the rendered plan.
 * @param props - The component's props.
 * @param props.done - Whether it is ticked.
 * @param props.children - What it is.
 * @returns The task.
 */
const Task = ({ done, children }: { done?: boolean; children: string }): ReactElement => (
  <li className="flex items-center gap-2.5">
    <span
      aria-hidden="true"
      className={`grid size-4 place-items-center rounded-[5px] border text-[10px] font-bold ${
        done ? "border-[#8b8fff] bg-[#8b8fff] text-white" : "border-[#9298a8]"
      }`}
    >
      {done && "✓"}
    </span>
    <span className="sr-only">{done ? "Done:" : "To do:"}</span>
    {children}
  </li>
);

/**
 * The plan as it reads.
 * @returns The rendered side.
 */
const Rendered = (): ReactElement => (
  <div className="px-6 py-8 text-sm leading-relaxed text-[#f4f5f8] lg:px-12">
    <p className="text-2xl font-semibold tracking-tight">Retry policy for webhooks</p>
    <p className="mt-2 flex flex-wrap gap-x-4 text-[13px] text-[#9298a8]">
      <span className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[#3ecf80]" />
        active
      </span>
      <span>billing-service</span>
      <span>3 February 2026</span>
    </p>
    <p className="mt-5 mb-1.5 text-base font-semibold">Goal</p>
    <p>
      Deliver every webhook <b className="font-semibold">at least once</b>, without flooding a
      customer&apos;s endpoint.
    </p>
    <div className="mt-4 rounded-xl bg-[#58b0f5]/10 px-4 py-3">
      <p className="font-semibold text-[#58b0f5]">Note</p>
      <p>A customer can pause deliveries.</p>
    </div>
    <p className="mt-5 mb-1.5 text-base font-semibold">Approach</p>
    <ul className="space-y-1">
      <Task done>Back off exponentially</Task>
      <Task>Stop after a day</Task>
    </ul>
  </div>
);

/**
 * Renders the window.
 * @returns The window, with its title bar.
 */
export const CompareWindow = (): ReactElement => (
  <figure className="overflow-hidden rounded-[1.25rem] border border-white/12 bg-[#111319] text-left shadow-float ring-8 ring-white/[0.03]">
    <figcaption className="flex h-11 items-center gap-2 border-b border-white/8 px-4 font-mono text-xs text-[#9298a8]">
      {[0, 1, 2].map((light) => (
        <span key={light} aria-hidden="true" className="size-2.5 rounded-full bg-white/12" />
      ))}
      <span className="ml-3 truncate">
        plans/billing-service/2026-02-03-webhook-retry-policy.md
      </span>
    </figcaption>
    <div className="relative grid grid-cols-1 lg:h-[31rem] lg:grid-cols-2">
      {/* The same words as the rendered side, so screen readers hear them once. */}
      <div
        aria-hidden="true"
        className="min-w-0 overflow-hidden bg-[#0b0d12] px-3 py-6 font-mono text-xs leading-7 text-[#b9bfce] lg:text-[13.5px] lg:leading-[1.85]"
      >
        {SOURCE.map((line, index) => (
          <SourceLine key={index} line={line} number={index + 1} />
        ))}
      </div>
      <div className="min-w-0 overflow-hidden border-white/10 max-lg:border-t">
        <Rendered />
      </div>
      <div
        aria-hidden="true"
        className="site-seam absolute inset-y-0 left-1/2 -ml-px w-0.5 max-lg:hidden"
      />
    </div>
  </figure>
);
