/**
 * @file A button that takes the reader back to the top of a long page. It appears once the page has
 * been scrolled past its start, which it learns from an observer on a marker at the top instead of
 * a scroll listener. After scrolling it moves focus to the page's title, so a keyboard or screen
 * reader user is not left at the bottom. It needs a script, so without one it is not shown.
 */

"use client";

import { useIntersectionObserver } from "@altalyst/hookify";
import { ArrowUp } from "lucide-react";
import type { ReactElement } from "react";

import { Icon } from "@/components/ui/icon";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

/** The id of the title that focus moves to. */
export const TITLE_ID = "page-title";

/**
 * Renders the marker, and the button once the marker has been scrolled out of view upwards.
 * @returns The marker and, when the reader is below the start, the button.
 * @example
 * <BackToTop />
 */
export const BackToTop = (): ReactElement => {
  const { ref: marker, entry } = useIntersectionObserver<HTMLSpanElement>();
  // The marker is above the window only when the reader has scrolled down, not when it is below.
  const below = entry !== undefined && !entry.isIntersecting && entry.boundingClientRect.top < 0;

  /**
   * Scrolls to the top, smoothly unless the reader prefers less motion, and focuses the title.
   */
  const toTop = (): void => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    document.getElementById(TITLE_ID)?.focus({ preventScroll: true });
  };

  return (
    <>
      <span ref={marker} aria-hidden="true" className="-mb-px block h-px" />
      {below && (
        <Tooltip label="Back to top" side="left">
          <button
            type="button"
            onClick={toTop}
            className="fixed right-4 bottom-4 z-20 flex size-11 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-float transition-colors hover:text-foreground sm:right-6 sm:bottom-6"
          >
            <span className="sr-only">Back to top</span>
            <Icon icon={ArrowUp} className="size-5" />
          </button>
        </Tooltip>
      )}
    </>
  );
};
