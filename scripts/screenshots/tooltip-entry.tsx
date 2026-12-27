/**
 * @file Shows the refresh button's tooltip on the screenshot page. A tooltip is only drawn by a
 * script, so the still button on the page is swapped for the real one, which is then focused. It is
 * bundled for the browser by `scripts/screenshots/run.mjs`.
 */

import { createRoot } from "react-dom/client";

import { RefreshControl } from "@/components/shell/refresh-control";

const still = document.querySelector("header button[aria-label^='Refresh']")?.parentElement;
if (still) {
  const live = document.createElement("div");
  // The button's own box keeps its place in the header, as if this one were not there.
  live.className = "contents";
  still.replaceWith(live);
  const picture = {
    pending: false,
    marked: true,
    /**
     * Does nothing, because nothing is pressed in a picture.
     * @returns Nothing.
     */
    onRefresh: () => undefined,
  };
  createRoot(live).render(<RefreshControl {...picture} />);
  // Focus from a script shows the tooltip as focus from the keyboard does.
  setTimeout(() => live.querySelector("button")?.focus(), 300);
}
