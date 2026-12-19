/**
 * @file The made-up content the README's screenshots show. Nothing here comes from a real repository:
 * the projects, plans, docs, commits and text are invented, so the images can be published.
 */

import { activityOf } from "@/features/dashboard/activity";
import type { ActivityEntry } from "@/features/dashboard/load-activity";
import type { PaletteResponse } from "@/components/shell/command-palette/palette";
import type { DiffRow } from "@/features/history/diff";
import type { Catalog } from "@/lib/catalog/catalog";
import { readEntry, type Entry } from "@/lib/catalog/entries";
import type { HistoryCommit } from "@/lib/github/reader/types";
import { NO_REPO } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";

/**
 * Builds a plan or doc from a path and its front matter.
 * @param path - The entry's path.
 * @param fields - The front matter lines.
 * @returns The entry.
 */
const entry = (path: string, ...fields: string[]): Entry => {
  const read = readEntry(path, `---\n${fields.join("\n")}\n---\n`);
  if (!read) {
    throw new Error(`Not an entry: ${path}`);
  }
  return read;
};

/** Every plan and doc in the sample repository. */
export const entries: readonly Entry[] = [
  entry(
    "plans/billing-service/2026-02-03-webhook-retry-policy.md",
    "title: Retry policy for webhooks",
    "status: active",
    "summary: Retry failed webhook deliveries with a capped back-off, and record every attempt.",
    "created: 2026-02-03",
    "repos: [acme/billing-api, acme/worker]",
    "related: [docs/billing-service/webhook-delivery-notes.md]",
  ),
  entry(
    "plans/billing-service/2026-02-10-invoice-export.md",
    "title: Invoice export to CSV",
    "status: active",
    "summary: Let finance export a month of invoices as one CSV file.",
    "created: 2026-02-10",
  ),
  entry(
    "plans/billing-service/2026-01-12-tax-rounding.md",
    "title: Tax rounding rules",
    "status: done",
    "created: 2026-01-12",
  ),
  entry(
    "plans/billing-service/2026-02-18-usage-metering.md",
    "title: Usage metering for the pro plan",
    "status: draft",
    "created: 2026-02-18",
  ),
  entry(
    "docs/billing-service/webhook-delivery-notes.md",
    "title: Webhook delivery notes",
    "status: current",
    "kind: reference",
    "updated: 2026-02-04",
  ),
  entry(
    "docs/billing-service/refund-decision.md",
    "title: Refunds stay manual",
    "status: outdated",
    "kind: decision",
    "updated: 2025-11-20",
  ),
  entry(
    "plans/mobile-app/2026-02-05-offline-sync.md",
    "title: Offline sync for notes",
    "status: active",
    "summary: Keep notes editable offline and merge them when the phone reconnects.",
    "created: 2026-02-05",
  ),
  entry(
    "plans/mobile-app/2026-01-20-push-opt-in.md",
    "title: Push notification opt-in",
    "status: done",
    "created: 2026-01-20",
  ),
  entry(
    "plans/mobile-app/2026-01-08-onboarding.md",
    "title: New onboarding flow",
    "status: done",
    "created: 2026-01-08",
  ),
  entry(
    "plans/mobile-app/2026-02-14-widget.md",
    "title: Home screen widget",
    "status: draft",
    "created: 2026-02-14",
  ),
  entry(
    "plans/mobile-app/2026-02-16-dark-icons.md",
    "title: Dark app icons",
    "status: wip",
    "created: 2026-02-16",
  ),
  entry(
    "docs/mobile-app/release-checklist.md",
    "title: Release checklist",
    "status: current",
    "kind: write-up",
    "updated: 2026-02-01",
  ),
  entry(
    "plans/design-system/2026-02-02-token-naming.md",
    "title: Design token naming",
    "status: active",
    "created: 2026-02-02",
  ),
  entry(
    "plans/design-system/2026-02-12-motion.md",
    "title: Motion guidelines",
    "status: draft",
    "created: 2026-02-12",
  ),
  entry(
    "docs/design-system/spacing-scale.md",
    "title: Spacing scale",
    "status: current",
    "kind: reference",
    "updated: 2026-01-28",
  ),
];

/** What the dashboard reads. One file is missing from the index, which gives it something to flag. */
export const catalog: Catalog = {
  sha: "9f3c2a71d4e8b05a6c1e7f2d3b4a5968778899aa",
  entries,
  drift: [
    {
      kind: "missing-row",
      path: "docs/design-system/spacing-scale.md",
      message: "docs/design-system/spacing-scale.md has no row in INDEX.md",
    },
  ],
  hasIndex: true,
};

/** The title of every entry, by path, for the links in a document's details. */
export const titles: ReadonlyMap<string, string> = new Map(
  entries.map((each) => [each.path, each.title]),
);

/** The sample document the reader screenshot shows, as a file with its front matter. */
export const documentText = `---
title: Retry policy for webhooks
status: active
---
Deliver every webhook at least once, without flooding a customer's endpoint while it is down. Retries back off
exponentially and stop after a day, and every attempt records its outcome so support can see what happened.

> [!NOTE]
> A customer can pause deliveries. Paused events are kept for seven days and sent in order when they resume.

## Goal

A webhook is delivered at least once, in order for the same customer, and a dead endpoint is never hit harder
than once a minute.

## Approach

Each attempt stores its outcome, and the next attempt time is computed from the attempt count. The worker change is
acme/worker#41 and the attempt history in the dashboard is acme/billing-api#118:

\`\`\`ts
const nextDelaySeconds = (attempt: number): number => Math.min(2 ** attempt * 30, 3600);
\`\`\`

| Attempt | Delay | Cumulative |
| --- | --- | --- |
| 1 | 1 minute | 1 minute |
| 2 | 2 minutes | 3 minutes |
| 3 | 4 minutes | 7 minutes |
| 6 | 32 minutes | about 1 hour |

### Giving up

After 24 hours the event is marked failed and the customer is emailed once.

## Open questions

- Whether a customer can replay a failed event from the dashboard.
- Whether the retry budget should differ for the pro plan.
`;

/** The entries of the sample document's log, in file order. */
export const logEntries: readonly LogEntry[] = [
  {
    date: "2026-02-03",
    body: "created from a planning chat; the backoff schedule and the give-up point were agreed.",
  },
  {
    date: "2026-02-05",
    body: "first attempt recorded for every delivery, with its outcome shown to support in the dashboard.",
  },
  {
    date: "2026-02-09",
    body: "decided that a paused customer's events are kept for seven days (decision 4).",
  },
  {
    date: "2026-02-09",
    body: "the retry worker (acme/worker#41) is in review, with the backoff table covered by tests for the first six attempts.",
  },
  {
    date: "2026-02-12",
    body: "the retry worker (acme/worker#41) is merged, so a failed delivery is now retried on the schedule above.",
  },
  {
    date: "2026-02-12",
    body: "`v1.1.0` of the delivery service released with the retry worker. Customers see the new attempt history in their dashboard, and support can replay an event from the same page. The rollout went out to every region at once, because the schedule only ever slows a retry down.",
  },
  {
    date: null,
    body: "a note from before the log kept dates: the pro plan may get a longer budget.",
  },
];

/**
 * The sample document with a log, put before the first section so a screenshot of the top of the
 * page shows it.
 */
export const loggedDocumentText = documentText.replace(
  "## Goal",
  `## Log

${logEntries.map((item) => `- ${item.date ? `${item.date}: ` : ""}${item.body}`).join("\n")}

## Goal`,
);

/** The recent activity the dashboard shows, from the sample documents' logs. */
export const activity: readonly ActivityEntry[] = activityOf(
  [
    { entry: entries[0]!, text: loggedDocumentText },
    {
      entry: entries[1]!,
      text: "## Log\n\n- 2026-02-14: decided to export one file per month, not one per account.\n- 2026-02-16: the export endpoint is merged, with the CSV columns agreed with finance.",
    },
    {
      entry: entries[3]!,
      text: "## Log\n\n- 2026-02-19: started from the metering spike; the counters will be kept per customer.",
    },
  ],
  6,
).map((item) => ({ ...item, context: NO_REPO }));

/** The commits that changed the sample document, newest first. */
export const commits: readonly HistoryCommit[] = [
  {
    sha: "e41b7d9a3c5f08126b7d9e0a1c2f3b4d5e6f7a8b",
    message: "Cap the retry delay at an hour",
    author: "Alex Rivera",
    date: "2026-02-12T09:30:00Z",
  },
  {
    sha: "9d2c6f81a4b73e5d0c1f2a3b4c5d6e7f8091a2b3",
    message: "Add the pause behaviour",
    author: "Sam Okafor",
    date: "2026-02-06T14:05:00Z",
  },
  {
    sha: "3f8a1c5e7b9d2046a8c0e1f3b5d7a9c1e3f5b7d9",
    message: "First draft of the retry policy",
    author: "Alex Rivera",
    date: "2026-02-03T11:20:00Z",
  },
];

/** The lines of the comparison between the first two commits. */
export const diffRows: readonly DiffRow[] = [
  { type: "same", text: "## Approach", oldNo: 14, newNo: 14 },
  { type: "same", text: "", oldNo: 15, newNo: 15 },
  {
    type: "remove",
    text: "Retry for up to a week, doubling the delay each time.",
    oldNo: 16,
    newNo: null,
  },
  {
    type: "add",
    text: "Each attempt stores its outcome, and the delay is capped at an hour.",
    oldNo: null,
    newNo: 16,
  },
  { type: "same", text: "", oldNo: 17, newNo: 17 },
  { type: "gap", skipped: 21 },
  { type: "same", text: "## Open questions", oldNo: 39, newNo: 39 },
  {
    type: "remove",
    text: "- Whether the retry budget should differ for the pro plan.",
    oldNo: 40,
    newNo: null,
  },
  {
    type: "add",
    text: "- Whether a customer can replay a failed event from the dashboard.",
    oldNo: null,
    newNo: 40,
  },
  {
    type: "add",
    text: "- Whether the retry budget should differ for the pro plan.",
    oldNo: null,
    newNo: 41,
  },
];

/** What the command palette answers for the query the screenshot types. */
export const paletteAnswer: PaletteResponse = {
  total: 3,
  results: [
    {
      title: "Retry policy for webhooks",
      project: "billing-service",
      type: "plan",
      status: "active",
      known: true,
      href: "/view/plans/billing-service/2026-02-03-webhook-retry-policy.md",
      snippet:
        "Deliver every webhook at least once, without flooding a customer's endpoint while it is down. Retries back off",
    },
    {
      title: "Webhook delivery notes",
      project: "billing-service",
      type: "doc",
      status: "current",
      known: true,
      href: "/view/docs/billing-service/webhook-delivery-notes.md",
      snippet:
        "…a delivery is retried when the endpoint answers with a 5xx, and never when it answers with a 4xx…",
    },
    {
      title: "Offline sync for notes",
      project: "mobile-app",
      type: "plan",
      status: "active",
      known: true,
      href: "/view/plans/mobile-app/2026-02-05-offline-sync.md",
      snippet: "…the sync queue retries with the same back-off as the server…",
    },
  ],
};
