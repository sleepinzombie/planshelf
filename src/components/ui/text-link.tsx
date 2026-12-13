/**
 * @file A link in running text that is tall enough to press with a finger on a phone.
 */

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";

/**
 * Renders a link in the accent colour. Prefetching is off, so nothing reads the repository until
 * the link is followed.
 * @param props - The component's props.
 * @param props.href - Where the link leads.
 * @param props.strong - Whether the text is medium weight, for a link that stands out from the text around it.
 * @param props.children - The link's text.
 * @returns The link.
 * @example
 * <TextLink href="/entries" strong>History</TextLink>
 */
export const TextLink = ({
  href,
  strong = false,
  children,
}: {
  href: string;
  strong?: boolean;
  children: ReactNode;
}): ReactElement => (
  <Link
    prefetch={false}
    href={href}
    className={`inline-block py-1.5 ${strong ? "font-medium " : ""}text-accent hover:underline sm:py-0`}
  >
    {children}
  </Link>
);
