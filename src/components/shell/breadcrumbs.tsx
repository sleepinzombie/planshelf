/**
 * @file The trail of links in the header, from the address of the page. It is a client component
 * only because the current address is known in the browser's router.
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";

import { breadcrumbs } from "@/lib/navigation/breadcrumbs";

/**
 * Renders the breadcrumbs.
 * @returns The trail, with the last step marked as the current page.
 * @example
 * <Breadcrumbs />
 */
export const Breadcrumbs = (): ReactElement => {
  const crumbs = breadcrumbs(usePathname() ?? "/");
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 lg:group-has-[[data-document-tabs]]/side:mr-92">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
        {crumbs.map((crumb, index) => (
          <li key={`${index}-${crumb.label}`} className="flex min-w-0 items-center gap-1.5">
            {index > 0 && <span aria-hidden="true">/</span>}
            {crumb.href === undefined ? (
              <span aria-current="page" className="truncate font-medium text-foreground">
                {crumb.label}
              </span>
            ) : (
              <Link
                prefetch={false}
                href={crumb.href}
                className="truncate hover:text-foreground hover:underline"
              >
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};
