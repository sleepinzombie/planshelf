/**
 * @file Gives the refresh button the commit the page was rendered at, which is what a newer one is
 * measured against. It shares the request's one read of the repository with the page.
 */

import type { ReactElement } from "react";

import { loadRepository } from "@/lib/catalog/load";
import type { WatchMode } from "@/lib/preferences/watch";

import { RefreshButton } from "./refresh-button";

/**
 * Renders the button, watching when the repository could be read.
 * @param props - The component's props.
 * @param props.mode - Whether to mark the button or refresh the page.
 * @param props.every - How often to check, in seconds.
 * @returns The button.
 * @example
 * <WatchedRefresh mode="auto" every={30} />
 */
export const WatchedRefresh = async ({
  mode,
  every,
}: {
  mode: Exclude<WatchMode, "off">;
  every: number;
}): Promise<ReactElement> => {
  const result = await loadRepository();
  return (
    <RefreshButton
      watch={result.status === "ok" ? { mode, every, sha: result.snapshot.sha } : undefined}
    />
  );
};
