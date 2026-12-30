/**
 * @file The made-up content of the public home page, in the shapes the app's own components take,
 * so the page shows them as they are. Nothing here comes from a repository.
 */

import type { PaletteRowContent } from "@/components/shell/command-palette/palette";
import type { ProjectSummary } from "@/lib/catalog/summary";
import type { DiffRow } from "@/lib/diff/diff";

/** Three projects, counted by status. */
export const PROJECTS: readonly ProjectSummary[] = [
  {
    project: "billing-service",
    counts: { active: 2, draft: 1, done: 1, current: 1, outdated: 1 },
    other: 0,
    total: 6,
  },
  { project: "design-system", counts: { active: 1, draft: 1, current: 1 }, other: 0, total: 3 },
  {
    project: "mobile-app",
    counts: { active: 1, draft: 1, done: 2, current: 1 },
    other: 1,
    total: 6,
  },
];

/** What was typed into the search. */
export const SEARCH_QUERY = "retry";

/** The rows that search finds. */
export const SEARCH_RESULTS: readonly Extract<PaletteRowContent, { kind: "entry" }>[] = [
  {
    kind: "entry",
    entry: {
      title: "Retry policy for webhooks",
      project: "billing-service",
      type: "plan",
      status: "active",
      known: true,
      href: "",
      snippet: "Deliver every webhook at least once, without flooding a customer's endpoint",
    },
  },
  {
    kind: "entry",
    entry: {
      title: "Webhook delivery notes",
      project: "billing-service",
      type: "doc",
      status: "current",
      known: true,
      href: "",
      snippet: "…a delivery is retried when the endpoint answers with a 5xx",
    },
  },
  {
    kind: "entry",
    entry: {
      title: "Offline sync for notes",
      project: "mobile-app",
      type: "plan",
      status: "active",
      known: true,
      href: "",
      snippet: "…the sync queue retries with the same back-off as the server",
    },
  },
];

/** The versions of one plan, newest first. */
export const VERSIONS = [
  { message: "Cap the retry delay at an hour", date: "12 February 2026" },
  { message: "Add the pause behaviour", date: "6 February 2026" },
  { message: "First draft of the retry policy", date: "3 February 2026" },
] as const;

/** What changed between the first and the newest of them. */
export const DIFF_ROWS: readonly DiffRow[] = [
  { type: "remove", text: "Retry for up to a week, doubling the delay.", oldNo: 16, newNo: null },
  { type: "add", text: "Stop after a day, capping the delay at an hour.", oldNo: null, newNo: 16 },
  { type: "gap", skipped: 21 },
  { type: "add", text: "- Can a customer replay a failed event?", oldNo: null, newNo: 40 },
];

/** The text in the editor, and what its preview renders. */
export const EDITOR_TEXT = `### Goal

A webhook is delivered **at least once**.

> [!NOTE]
> A customer can pause deliveries.
`;
