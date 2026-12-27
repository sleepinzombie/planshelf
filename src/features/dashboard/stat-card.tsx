/**
 * @file A headline number on the dashboard, which links to the entries it counts. The numbers sit in
 * one row, with thin lines between them that are the row's background showing through.
 */

import Link from "next/link";
import type { ReactElement } from "react";

/**
 * One headline number, which links to the entries it counts.
 * @param props - The component's props.
 * @param props.href - Where the entries it counts are.
 * @param props.count - The number.
 * @param props.label - What the number counts.
 * @param props.tone - The colour of the number: `warn` when it is a problem to look at.
 * @returns The number and its label.
 * @example
 * <StatCard href="/drift" count={2} label="Need attention" tone="warn" />
 */
export const StatCard = ({
  href,
  count,
  label,
  tone,
}: {
  href: string;
  count: number;
  label: string;
  tone?: "warn";
}): ReactElement => (
  <Link
    prefetch={false}
    href={href}
    className="group bg-surface px-5 py-4 max-lg:odd:pl-0 lg:first:pl-0"
  >
    <span
      className={`block text-2xl font-semibold tracking-tight tabular-nums ${
        tone === "warn" ? "text-warn" : ""
      }`}
    >
      {count}
    </span>
    <span className="text-sm text-muted transition-colors group-hover:text-foreground">
      {label}
    </span>
  </Link>
);
