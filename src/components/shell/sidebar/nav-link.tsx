/**
 * @file A link in the sidebar that marks itself as the current page. It is a client component only
 * because the current address is known in the browser's router. Prefetching is off, so nothing
 * reads the repository until a page is actually opened.
 */

"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactElement, ReactNode } from "react";

import { projectOf } from "@/lib/navigation/breadcrumbs";

import { useSidebar } from "./sidebar-context";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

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
 * @param props.label - The link's name as text, shown as a tooltip when the sidebar is a rail of icons, where the visible label is gone.
 * @param props.children - The link's label.
 * @param props.count - What is counted at the end, such as how many entries a project has.
 * @returns The link.
 * @example
 * <NavLink href="/drift" match={{ kind: "path", path: "/drift" }}>Drift</NavLink>
 */
export const NavLink = ({
  href,
  match,
  icon,
  label,
  children,
  count,
}: {
  href: string;
  match: Match;
  icon?: ReactNode;
  label: string;
  children: ReactNode;
  count?: ReactNode;
}): ReactElement => {
  const { collapsed } = useSidebar();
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
    <Tooltip label={label} disabled={!collapsed}>
      <Link
        prefetch={false}
        href={href}
        aria-current={current ? "page" : undefined}
        className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-muted max-lg:py-2 transition-colors lg:group-data-[collapsed=true]/side:justify-center lg:group-data-[collapsed=true]/side:px-0 hover:bg-foreground/5 hover:text-foreground aria-[current=page]:bg-foreground/8 aria-[current=page]:font-medium aria-[current=page]:text-foreground"
      >
        {icon}
        <span className="min-w-0 truncate lg:group-data-[collapsed=true]/side:sr-only">
          {children}
        </span>
        {count !== undefined && (
          <span className="ml-auto text-xs tabular-nums lg:group-data-[collapsed=true]/side:hidden">
            {count}
          </span>
        )}
      </Link>
    </Tooltip>
  );
};
