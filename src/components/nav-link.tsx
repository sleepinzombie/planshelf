/**
 * @file A link in the sidebar that marks itself as the current page. It is a client component only
 * because the current address is known in the browser's router. Prefetching is off, so nothing
 * reads the repository until a page is actually opened.
 */

"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactElement, ReactNode } from "react";

import { projectOf } from "@/lib/plans/breadcrumbs";

/** How a link decides it is the current page. */
type Match =
  /** The page is exactly this path. */
  | { kind: "path"; path: string }
  /** The page is the list, with no project chosen. */
  | { kind: "list" }
  /** The page is the list for, or a file of, this project. */
  | { kind: "project"; project: string };

/**
 * Renders a link, marked with `aria-current="page"` when it is the page being shown.
 * @param props - The component's props.
 * @param props.href - Where the link goes.
 * @param props.match - When the link counts as the current page.
 * @param props.icon - An icon shown before the label.
 * @param props.children - The link's label.
 * @param props.count - A number shown at the end, such as how many entries a project has.
 * @returns The link.
 * @example
 * <NavLink href="/drift" match={{ kind: "path", path: "/drift" }}>Drift</NavLink>
 */
export const NavLink = ({
  href,
  match,
  icon,
  children,
  count,
}: {
  href: string;
  match: Match;
  icon?: ReactNode;
  children: ReactNode;
  count?: number;
}): ReactElement => {
  const pathname = usePathname() ?? "";
  const params = useSearchParams() ?? new URLSearchParams();
  const project = projectOf(pathname, params);
  const current =
    match.kind === "path"
      ? pathname === match.path
      : match.kind === "list"
        ? pathname === "/entries" && project === null
        : project === match.project;
  return (
    <Link
      prefetch={false}
      href={href}
      aria-current={current ? "page" : undefined}
      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-muted transition-colors hover:bg-raised hover:text-foreground aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent"
    >
      {icon}
      {children}
      {count !== undefined && <span className="ml-auto text-xs tabular-nums">{count}</span>}
    </Link>
  );
};
