/**
 * @file The button at the right of the header that shows the repository as it is now. The server
 * reads the newest commit on every request, but an open page, the sidebar's counts and the pages
 * the browser keeps for Back and Forward stay as they were, so the button asks Next.js to render
 * the route again. That keeps the scroll position and whatever has been opened on the page.
 *
 * The pages with a form have no button. What has been typed there would stay, so it would not show
 * the newer text, and saving already refuses to write over a newer commit.
 *
 * When the viewer asked for it, the button also watches for a newer commit, and then either shows a
 * dot or presses itself.
 */

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useTransition, type ReactElement } from "react";

import type { WatchMode } from "@/lib/preferences/watch";

import { RefreshControl } from "./refresh-control";
import { useCommitWatch } from "./use-commit-watch";

const FORM_PAGE = /^\/(?:edit|new)(?:\/|$)/;

/** What to watch for, when the viewer asked for it. */
export type Watch = {
  /** Whether to mark the button or refresh the page. */
  mode: Exclude<WatchMode, "off">;
  /** How often to check, in seconds. */
  every: number;
  /** The commit the page was rendered at. */
  sha: string;
};

/**
 * Renders the button.
 * @param props - The component's props.
 * @param props.watch - What to watch for, or nothing to only refresh when pressed.
 * @returns The button, or nothing on a page with a form.
 * @example
 * <RefreshButton watch={{ mode: "dot", every: 30, sha }} />
 */
export const RefreshButton = ({ watch }: { watch?: Watch }): ReactElement | null => {
  const onForm = FORM_PAGE.test(usePathname() ?? "/");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const newer = useCommitWatch(!onForm && watch ? watch.sha : null, watch?.every);
  const auto = watch?.mode === "auto";

  const refresh = useCallback(
    (): void => startTransition(() => router.refresh()),
    [router, startTransition],
  );

  // It runs once for each newer commit, so a refresh that does not catch up is not repeated.
  useEffect(() => {
    if (auto && newer !== null) {
      refresh();
    }
  }, [auto, newer, refresh]);

  if (onForm) {
    return null;
  }
  return <RefreshControl pending={pending} marked={!auto && newer !== null} onRefresh={refresh} />;
};
