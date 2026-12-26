/**
 * @file The palette's dialog: opening it with Cmd+K or Ctrl+K and from the sidebar, closing it with the
 * same keys, and going to a page when a row is chosen.
 */

"use client";

import { useEventListener, useHotkey } from "@altalyst/hookify";
import { useRouter } from "next/navigation";
import { useCallback, useRef, type RefObject } from "react";

/** The event the sidebar sends to open the palette. */
export const OPEN_PALETTE = "planshelf:open-palette";

// Naming the event here lets it be listened for on the window without passing the window in, which
// does not exist while the page is rendered on the server.
declare global {
  interface WindowEventMap {
    [OPEN_PALETTE]: Event;
  }
}

/** Cmd or Ctrl, on any platform, so a keyboard from the other kind of machine works too. */
const SHORTCUT = ["meta+k", "ctrl+k"];

/** What the palette's markup needs from its dialog. */
export type PaletteDialog = {
  /** For the `dialog` element. */
  dialog: RefObject<HTMLDialogElement | null>;
  /** For the search field, which is selected when the palette opens. */
  field: RefObject<HTMLInputElement | null>;
  /** Closes the palette and goes to a page. */
  go: (href: string) => void;
  /** Closes the palette. */
  close: () => void;
};

/**
 * Wires the dialog to the keyboard and to the sidebar's button.
 * @returns The refs for the elements, and the ways to go to a page and to close.
 * @example
 * const { dialog, field, go, close } = usePaletteDialog();
 */
export const usePaletteDialog = (): PaletteDialog => {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const open = useCallback((): void => {
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
    field.current?.select();
  }, []);

  // Cmd+K or Ctrl+K opens the palette, and closes it again on the same keys.
  const toggle = useCallback((): void => {
    if (dialog.current?.open) {
      dialog.current.close();
    } else {
      open();
    }
  }, [open]);
  // A held key counts each time, so the browser never gets to act on a repeat of it.
  useHotkey(SHORTCUT, toggle, { repeat: true });
  useEventListener(OPEN_PALETTE, open);

  const close = useCallback((): void => dialog.current?.close(), []);
  const go = useCallback(
    (href: string): void => {
      dialog.current?.close();
      router.push(href);
    },
    [router],
  );

  return { dialog, field, go, close };
};
