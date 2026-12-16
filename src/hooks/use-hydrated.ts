/**
 * @file A hook that tells a component whether a script is running in the browser. Pages are
 * rendered on the server first, so a control that needs a script can be left out of that markup
 * and shown once the page is live.
 */

import { useSyncExternalStore } from "react";

/**
 * Subscribes to nothing. It only lets a value differ between the server and the browser.
 * @returns A function that unsubscribes, which does nothing.
 */
const subscribe = (): (() => void) => () => undefined;

/**
 * Says whether the page is live in the browser.
 * @returns False while rendering on the server and during hydration, true afterwards.
 * @example
 * const scripted = useHydrated();
 * if (!scripted) {
 *   return null;
 * }
 */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
