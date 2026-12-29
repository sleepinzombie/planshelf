/**
 * @file Asks `/api/head` whether the repository has moved since the page was rendered: at the interval
 * the viewer chose while the tab is visible, and as soon as it is returned to. A hidden tab asks
 * nothing.
 */

"use client";

import { useEventListener, useInterval } from "@altalyst/hookify";
import { useRef, useState } from "react";

import { DEFAULT_WATCH_EVERY } from "@/lib/preferences/watch";

/**
 * Watches for a commit newer than the one on screen. An answer is only compared with the commit that
 * was on screen when it was asked for, so one that arrives after the page was rendered again cannot
 * report that page as old.
 * @param sha - The commit the page was rendered at, or null to watch nothing.
 * @param every - How long between two checks, in seconds.
 * @returns The newer commit's SHA, or null when there is none.
 * @example
 * const newer = useCommitWatch(sha, 60);
 */
export const useCommitWatch = (
  sha: string | null,
  every: number = DEFAULT_WATCH_EVERY,
): string | null => {
  const [seen, setSeen] = useState<{ against: string; head: string } | null>(null);
  const asking = useRef(false);

  /** Asks once, unless the tab is hidden or an answer is still awaited. */
  const check = async (): Promise<void> => {
    if (sha === null || asking.current || document.visibilityState !== "visible") {
      return;
    }
    asking.current = true;
    try {
      const response = await fetch("/api/head", { credentials: "same-origin" });
      // A failure is left to the next check: the page on screen is still good to read.
      if (response.ok) {
        const { sha: head } = (await response.json()) as { sha: string };
        setSeen({ against: sha, head });
      }
    } catch {
      // Offline, or the request was cut off, which the next check covers.
    } finally {
      asking.current = false;
    }
  };

  const onPage = typeof document === "undefined" ? null : document;
  const onWindow = typeof window === "undefined" ? null : window;
  useInterval(check, sha === null ? null : every * 1000);
  useEventListener("visibilitychange", check, onPage);
  // A window that stayed visible beside the one in use fires no visibility change.
  useEventListener("focus", check, onWindow);

  return seen && seen.against === sha && seen.head !== sha ? seen.head : null;
};
