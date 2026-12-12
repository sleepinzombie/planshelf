/**
 * @file A hook that follows a CSS media query, such as the width of the window.
 */

import { useCallback, useSyncExternalStore } from "react";

/**
 * Says whether a media query matches now, and renders again when that changes.
 * @param query - The media query, such as `(min-width: 64rem)`.
 * @returns Whether it matches. False on the server, where there is no window.
 * @example
 * const wide = useMediaQuery(WIDE);
 */
export const useMediaQuery = (query: string): boolean => {
  // Both functions depend only on the query, so React keeps one subscription for as long as it
  // stays the same instead of subscribing again on every render.
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    [query],
  );
  const snapshot = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, snapshot, () => false);
};
