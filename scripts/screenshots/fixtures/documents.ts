/**
 * @file The sample document of the README's screenshots, as text and as the entries of its log.
 */

import type { LogEntry } from "@/lib/markdown/log";

/** The sample document's path, which the reader and the comparison are about. */
export const DOCUMENT = "plans/billing-service/2026-02-03-webhook-retry-policy.md";

/** The sample document the reader screenshot shows, as a file with its front matter. */
export const documentText = `---
title: Retry policy for webhooks
status: active
---
# Retry policy for webhooks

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
