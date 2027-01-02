/**
 * @file The switch between the two layouts of a comparison. Each choice is a link, so it works
 * without a script and the choice is part of the address.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/reader/types";
import { compareHref } from "@/lib/navigation/hrefs";

import type { DiffLayout } from "@/components/diff/diff-styles";

/**
 * Renders the switch.
 * @param props - The component's props.
 * @param props.path - The file's path.
 * @param props.from - The older commit.
 * @param props.to - The newer commit.
 * @param props.layout - The layout in use.
 * @returns The switch.
 * @example
 * <LayoutSwitch path={path} from={a} to={b} layout="unified" />
 */
export const LayoutSwitch = ({
  path,
  from,
  to,
  layout,
}: {
  path: string;
  from: HistoryCommit;
  to: HistoryCommit;
  layout: DiffLayout;
}): ReactElement => (
  <nav aria-label="Layout" className="flex rounded-full border border-line bg-card p-1 text-sm">
    {(["unified", "split"] as const).map((choice) => (
      <Link
        key={choice}
        prefetch={false}
        href={`${compareHref(path, from.sha, to.sha)}&layout=${choice}`}
        aria-current={choice === layout ? "true" : undefined}
        className="rounded-full px-3.5 py-1.5 text-muted capitalize transition-colors not-aria-[current=true]:hover:text-foreground aria-[current=true]:bg-foreground aria-[current=true]:font-medium aria-[current=true]:text-surface sm:py-1"
      >
        {choice}
      </Link>
    ))}
  </nav>
);
