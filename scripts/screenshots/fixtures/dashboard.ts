/**
 * @file The made-up recent activity the dashboard shows, and the made-up answer of the command palette.
 */

import { activityOf } from "@/features/dashboard/activity";
import type { ActivityEntry } from "@/features/dashboard/load-activity";
import type { PaletteResponse } from "@/components/shell/command-palette/palette";
import { NO_REPO } from "@/lib/markdown/context";

import { loggedDocumentText } from "./documents";
import { entries } from "./repository";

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
