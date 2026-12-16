/**
 * @file A headline number on the dashboard, which links to the entries it counts.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CARD, CARD_LINK } from "@/components/ui/styles";

/**
 * One headline number, which links to the entries it counts.
 * @param props - The component's props.
 * @param props.href - Where the entries it counts are.
 * @param props.count - The number.
 * @param props.label - What the number counts.
 * @param props.tone - The colour of the number: `warn` when it is a problem to look at.
 * @returns The card.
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
  <Link prefetch={false} href={href} className={`${CARD} ${CARD_LINK}`}>
    <span
      className={`block text-3xl font-semibold tracking-tight tabular-nums ${
        tone === "warn" ? "text-warn" : ""
      }`}
    >
      {count}
    </span>
    <span className="text-sm text-muted">{label}</span>
  </Link>
);
