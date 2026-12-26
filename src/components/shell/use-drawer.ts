/**
 * @file The sidebar as a drawer on a narrow screen. It closes on Escape, when the window becomes wide
 * enough to show the sidebar for good and when the page changes, it takes focus when it opens and
 * gives it back to the button that opened it when it closes.
 */

"use client";

import { useHotkey, useMediaQuery } from "@altalyst/hookify";
import { useEffect, useRef, useState, type RefObject } from "react";

import { WIDE } from "./screen";

/** The drawer's state and the elements it moves focus between. */
export type Drawer = {
  /** Whether the drawer is open on the page that is showing. */
  open: boolean;
  /** Opens the drawer on the page that is showing. */
  show: () => void;
  /** Closes the drawer. */
  hide: () => void;
  /** For the button that opens it. */
  button: RefObject<HTMLButtonElement | null>;
  /** For the drawer itself. */
  panel: RefObject<HTMLElement | null>;
};

/**
 * Keeps the drawer.
 * @param pathname - The page that is showing, so the drawer is closed again as soon as it changes.
 * @returns The state, the ways to change it and the refs for the two elements.
 * @example
 * const { open, show, hide, button, panel } = useDrawer(pathname);
 */
export const useDrawer = (pathname: string): Drawer => {
  // The drawer remembers the page it was opened on, so it is closed again as soon as the page
  // changes, without an effect that sets state.
  const [openOn, setOpenOn] = useState<string | null>(null);
  // Forgetting the page as well, in the same render, keeps the drawer from opening again when the
  // user comes back to the page it was opened on, such as with the browser's back button.
  if (openOn !== null && openOn !== pathname) {
    setOpenOn(null);
  }
  const open = openOn !== null && openOn === pathname;
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      panel.current?.focus();
    } else if (wasOpen.current) {
      button.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  /**
   * Opens the drawer on the page that is showing.
   */
  const show = (): void => setOpenOn(pathname);
  /**
   * Closes the drawer.
   */
  const hide = (): void => setOpenOn(null);

  // Escape closes the drawer from anywhere in it, a field included, and is still left to the
  // browser and to whatever else listens for it.
  useHotkey("escape", hide, { enabled: open, enableOnFormTags: true, preventDefault: false });
  // The drawer also closes when the window becomes wide enough to show the sidebar for good, so
  // the page is not left inert.
  useMediaQuery(WIDE, {
    /**
     * Closes the drawer on a window that has become wide.
     * @param wide - Whether it is wide now.
     */
    onChange: (wide) => {
      if (wide) {
        hide();
      }
    },
  });

  return { open, show, hide, button, panel };
};
