/**
 * @file The label that shows what state a pull request or an issue is in, as GitHub says it. It is
 * made here from the state alone, so nothing GitHub sends is ever shown as markup.
 */

import type { ReactElement } from "react";

import type { ReferenceState } from "@/lib/github/reference-details";

/** What each state is called, and the colour of its dot. Every class is written out in full, because Tailwind only creates the classes it finds in the source. */
const STATES: Readonly<Record<ReferenceState, { label: string; dot: string }>> = {
  open: { label: "Open", dot: "bg-ok" },
  draft: { label: "Draft", dot: "bg-muted/60" },
  merged: { label: "Merged", dot: "bg-accent" },
  closed: { label: "Closed", dot: "bg-bad" },
  "not-planned": { label: "Closed as not planned", dot: "bg-muted/60" },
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
  <span className="inline-flex items-center gap-1.5 text-xs text-foreground">
    <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${STATES[state].dot}`} />
    {STATES[state].label}
  </span>
);
