/**
 * @file The top of a page that is not a document: its title, and a line that says what is on it.
 */

import type { ReactElement, ReactNode } from "react";

import { PAGE_TITLE } from "./styles";

/**
 * Renders the header.
 * @param props - The component's props.
 * @param props.title - The page's title.
 * @param props.children - A line under the title, such as what the page shows.
 * @returns The header.
 * @example
 * <PageHeader title="List">Every plan and doc.</PageHeader>
 */
export const PageHeader = ({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}): ReactElement => (
  <header className="flex flex-col gap-1">
    <h1 className={PAGE_TITLE}>{title}</h1>
    {children && <div className="max-w-prose text-sm text-muted">{children}</div>}
  </header>
);
