/**
 * @file The section about knowing what is still active: file names on one side, and each project's
 * entries counted by status on the other.
 */

import type { ReactElement } from "react";

import { projectColour } from "@/components/ui/project-colours";
import { StatusBar } from "@/components/ui/status-bar";
import { STATUS_COLOURS, UNKNOWN_STATUS_COLOUR } from "@/components/ui/status-colours";
import { STATUS_COLUMNS, type ProjectSummary } from "@/lib/catalog/summary";

import { PROJECTS } from "./samples";
import { SplitSection, type RawLine } from "./split-section";
import { CARD_LIGHT } from "./styles";

const FILES: readonly RawLine[] = [
  { text: "$ ls plans/*", tone: "command" },
  { text: "" },
  { text: "plans/billing-service:" },
  { text: "2026-01-12-ledger-export.md" },
  { text: "2026-02-03-webhook-retry-policy.md" },
  { text: "2026-02-10-invoice-csv.md" },
  { text: "2026-02-18-usage-metering.md" },
  { text: "" },
  { text: "plans/design-system:" },
  { text: "2026-02-02-token-naming.md" },
  { text: "2026-02-12-motion.md" },
  { text: "" },
  { text: "plans/mobile-app:" },
  { text: "2026-02-05-offline-sync.md" },
  { text: "2026-02-14-home-widget.md" },
  { text: "...", tone: "dim" },
];

/**
 * The counts of one project. They are not links, unlike on the dashboard, since there is nothing
 * behind them here.
 * @param props - The component's props.
 * @param props.project - The project's counts.
 * @param props.index - Its place, which decides its colour.
 * @returns The list item.
 */
const Project = ({ project, index }: { project: ProjectSummary; index: number }): ReactElement => {
  const counts = [
    ...STATUS_COLUMNS.map((status) => ({
      name: status,
      count: project.counts[status] ?? 0,
      dot: (STATUS_COLOURS[status] ?? UNKNOWN_STATUS_COLOUR).dot,
    })),
    { name: "other", count: project.other, dot: UNKNOWN_STATUS_COLOUR.dot },
  ].filter(({ count }) => count > 0);
  return (
    <li className="flex flex-col gap-2.5 border-t border-line py-4 first:border-t-0">
      <p className="flex items-center gap-2.5 text-sm font-medium">
        <span aria-hidden="true" className={`size-2.5 rounded-sm ${projectColour(index)}`} />
        {project.project}
        <span className="ml-auto font-normal text-muted tabular-nums">{project.total} entries</span>
      </p>
      <StatusBar project={project} />
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {counts.map(({ name, count, dot }) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
            {name} <b className="font-medium text-foreground tabular-nums">{count}</b>
          </span>
        ))}
      </p>
    </li>
  );
};

/**
 * Renders the section.
 * @returns The section, which the header's "Features" link leads to.
 */
export const ActivePlans = (): ReactElement => (
  <SplitSection
    id="features"
    split={40}
    lines={FILES}
    label="Overview"
    title="File names can't tell you what's still active."
    summary="Planshelf reads the status in each file and adds it up by project."
  >
    <ul className={`${CARD_LIGHT} px-5 py-1 lg:px-6`}>
      {PROJECTS.map((project, index) => (
        <Project key={project.project} project={project} index={index} />
      ))}
    </ul>
  </SplitSection>
);
