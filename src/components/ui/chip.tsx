/**
 * @file A small rounded link, used for a filter that is set and for a status on a project's card.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

/**
 * Renders a chip. Prefetching is off, so nothing reads the repository until the chip is followed.
 * @param props - The component's props.
 * @param props.href - Where the chip leads.
 * @param props.children - What is written in it.
 * @returns The link.
 * @example
 * <Chip href="/entries">All entries</Chip>
 */
export const Chip = ({ href, children }: { href: string; children: ReactNode }): ReactElement => (
  <Link
    prefetch={false}
    href={href}
    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-xs text-muted transition-colors hover:text-foreground"
  >
    {children}
  </Link>
);
