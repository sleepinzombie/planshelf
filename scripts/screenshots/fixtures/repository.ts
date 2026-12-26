/**
 * @file The made-up repository the README's screenshots show: its plans and docs, the catalog read from them and
 * their titles. Nothing here comes from a real repository, so the images can be published.
 */

import type { Catalog } from "@/lib/catalog/catalog";
import { readEntry, type Entry } from "@/lib/catalog/entries";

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
