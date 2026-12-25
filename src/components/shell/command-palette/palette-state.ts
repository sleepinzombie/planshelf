/**
 * @file The decisions the command palette makes that need no browser: which row an arrow key moves
 * the choice to, and what the line under the list says.
 */

import type { Found } from "./use-palette-search";

/** The line under the list when nothing more needs saying. */
const HINT = "Arrow keys to move, Enter to open, Esc to close.";

/**
 * Moves the choice one row with an arrow key, wrapping around at either end.
 * @param key - The key that was pressed.
 * @param current - The row that is chosen now.
 * @param count - How many rows there are.
 * @returns The row to choose, or null when the key is not an arrow.
 * @example
 * moveChoice("ArrowUp", 0, 5); // 4
 */
export const moveChoice = (key: string, current: number, count: number): number | null => {
  if (key !== "ArrowDown" && key !== "ArrowUp") {
    return null;
  }
  if (count === 0) {
    return 0;
  }
  const step = key === "ArrowDown" ? 1 : -1;
  return (current + step + count) % count;
};

/**
 * Keeps the choice on a row that exists, because the list can get shorter after a new answer.
 * @param chosen - The row that was chosen.
 * @param count - How many rows there are.
 * @returns The row to show as chosen.
 * @example
 * clampChoice(7, 3); // 2
 */
export const clampChoice = (chosen: number, count: number): number =>
  Math.min(chosen, Math.max(count - 1, 0));

/**
 * Says what the line under the list shows.
 * @param found - What is known about the last question.
 * @param shown - How many results are listed.
 * @returns The sentence.
 * @example
 * statusLine({ state: "failed" }, 0); // "The search failed. You can still open the search page."
 */
export const statusLine = (found: Found, shown: number): string => {
  switch (found.state) {
    case "loading":
      return "Searching...";
    case "failed":
      return "The search failed. You can still open the search page.";
    case "idle":
      return HINT;
    case "done":
      if (shown === 0) {
        return "No plans or docs matched.";
      }
      return found.total > shown ? `Showing ${shown} of ${found.total}.` : HINT;
  }
};
