/**
 * @file The label that shows what state a pull request or an issue is in, as GitHub says it. It is
 * made here from the state alone, so nothing GitHub sends is ever shown as markup.
 */

import type { ReactElement } from "react";

import type { ReferenceState } from "@/lib/github/reference-details";

/** What each state is called, and its colours. Every class is written out in full, because Tailwind only creates the classes it finds in the source. */
const STATES: Readonly<Record<ReferenceState, { label: string; style: string }>> = {
  open: { label: "Open", style: "bg-ok/15 text-ok" },
  draft: { label: "Draft", style: "bg-raised text-muted" },
  merged: { label: "Merged", style: "bg-info/15 text-info" },
  closed: { label: "Closed", style: "bg-bad/15 text-bad" },
  "not-planned": { label: "Closed as not planned", style: "bg-raised text-muted" },
};

/**
 * Renders the badge.
 * @param props - The component's props.
 * @param props.state - The state of the pull request or issue.
 * @returns The badge.
 * @example
 * <ReferenceStateBadge state="merged" />
 */
export const ReferenceStateBadge = ({ state }: { state: ReferenceState }): ReactElement => (
  <span
    className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATES[state].style}`}
  >
    {STATES[state].label}
  </span>
);
