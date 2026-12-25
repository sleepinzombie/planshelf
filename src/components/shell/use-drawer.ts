/**
 * @file The sidebar as a drawer on a narrow screen. It closes on Escape, when the window becomes wide
 * enough to show the sidebar for good and when the page changes, it takes focus when it opens and
 * gives it back to the button that opened it when it closes.
 */

"use client";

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

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    /**
     * Closes the drawer.
     */
    const close = (): void => setOpenOn(null);
    /**
     * Closes the drawer on Escape.
     * @param event - The key press.
     */
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        close();
      }
    };
    const wide = window.matchMedia(WIDE);
    /**
     * Closes the drawer when the window becomes wide enough to show the sidebar for good, so the
     * page is not left inert.
     * @param event - The media query change.
     */
    const onResize = (event: MediaQueryListEvent): void => {
      if (event.matches) {
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onResize);
    };
  }, [open]);

  /**
   * Opens the drawer on the page that is showing.
   */
  const show = (): void => setOpenOn(pathname);
  /**
   * Closes the drawer.
   */
  const hide = (): void => setOpenOn(null);

  return { open, show, hide, button, panel };
};
