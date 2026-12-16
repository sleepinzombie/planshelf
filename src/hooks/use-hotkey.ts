/**
 * @file A hook that runs a function when a key is pressed together with Cmd (on a Mac) or Ctrl.
 */

import { useEffect } from "react";

/**
 * Calls a function when the key is pressed with Cmd or Ctrl, and stops the browser from doing
 * what it would do with that key.
 * @param key - The key, in lower case, such as `k`.
 * @param handler - What to do. It should be stable, such as one made with `useCallback`, or the
 * listener is replaced on every render.
 * @example
 * useHotkey("k", toggle);
 */
export const useHotkey = (key: string, handler: () => void): void => {
  useEffect(() => {
    /**
     * Runs the handler when the keys match.
     * @param event - The key press.
     */
    const onKey = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === key) {
        event.preventDefault();
        handler();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [key, handler]);
};
