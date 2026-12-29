/**
 * @file What choosing a row of the list does. On a wide screen with the preview on, a click shows the
 * row's entry beside the list, and a second click on it opens the document. The arrow keys move from
 * row to row and take the preview with them, Enter opens the document and Escape closes the preview.
 *
 * Every row stays a link to its document, so a new tab, a narrow screen, a page without a script and
 * a screen reader all get what the link says. Focus stays on the row, and nothing moves it into the
 * preview.
 */

"use client";

import { useDebouncedCallback } from "@altalyst/hookify";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useLayoutEffect,
  useOptimistic,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";

import { listHref } from "@/lib/navigation/hrefs";

import type { Filters } from "@/features/entries/filters";

/** The width from which there is room for a preview, the same media query as Tailwind's `xl`. */
const ROOM = "(min-width: 80rem)";

/** How long the keyboard rests on a row before it is asked for, so running down the list asks once. */
const REST_MS = 150;

/** The rows of the list. */
const ROW = "a[data-entry]";

/** What the list needs to show a preview and to follow the reader. */
export type Preview = {
  /** The path of the entry to show, at once when it is chosen, or null for none. */
  current: string | null;
  /** Whether the preview the server sent is of another entry than the one that was chosen. */
  busy: boolean;
  /** Goes on the element around the list and the preview. */
  area: RefObject<HTMLDivElement | null>;
  /** Answers a click on a row. */
  press: (event: MouseEvent<HTMLAnchorElement>, path: string) => void;
  /** Answers a key pressed anywhere in the list or the preview. */
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  /** Closes the preview and puts focus back on its row. */
  close: () => void;
};

/**
 * Finds the row a key moves to.
 * @param key - The key that was pressed.
 * @param index - The row that has focus.
 * @param count - How many rows there are.
 * @returns The row's place, or null for a key that does not move.
 */
const rowForKey = (key: string, index: number, count: number): number | null => {
  switch (key) {
    case "ArrowDown":
      return Math.min(index + 1, count - 1);
    case "ArrowUp":
      return Math.max(index - 1, 0);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
};

/**
 * Whether a press has a key held with it, which is then the browser's: a new tab, or the page's end.
 * @param event - The click or the key press.
 * @returns Whether one is held.
 */
const hasModifier = (event: MouseEvent | KeyboardEvent): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Follows the chosen row.
 * @param chosen - The entry the address asks for, or null.
 * @param filters - The filters that are set, which stay in the address.
 * @param on - Whether the reader wants a preview.
 * @returns The state and what to attach to the list.
 * @example
 * const { area, press, onKeyDown } = usePreview(chosen, filters, true);
 */
export const usePreview = (chosen: string | null, filters: Filters, on: boolean): Preview => {
  const router = useRouter();
  const [asked, ask] = useOptimistic(chosen);
  const current = on ? asked : null;
  const area = useRef<HTMLDivElement>(null);
  const held = useRef<{ row: HTMLElement; top: number } | null>(null);

  /**
   * Lists the rows.
   * @returns The links, in the order they are shown.
   */
  const rows = (): HTMLElement[] => [...(area.current?.querySelectorAll<HTMLElement>(ROW) ?? [])];

  // The list gets narrower when the preview opens and wider when it closes, so rows can change height.
  // The one the reader is at is put back where it was in the window.
  const open = current !== null;
  useLayoutEffect(() => {
    if (held.current) {
      const { row, top } = held.current;
      window.scrollBy({ top: row.getBoundingClientRect().top - top, behavior: "instant" });
      held.current = null;
    }
  }, [open]);

  /**
   * Shows an entry, or none. Opening and closing the preview are steps Back can undo. Going from one
   * row to the next is not, or Back would walk through every row that was looked at.
   * @param path - The entry's path, or null to close the preview.
   */
  const show = (path: string | null): void => {
    const row = rows().find((each) => each.dataset.entry === (path ?? current));
    held.current =
      row && open !== (path !== null) ? { row, top: row.getBoundingClientRect().top } : null;
    const href = listHref({ ...filters, entry: path ?? "" });
    startTransition(() => {
      ask(path);
      if (open && path !== null) {
        router.replace(href, { scroll: false });
      } else {
        router.push(href, { scroll: false });
      }
    });
  };
  const showSoon = useDebouncedCallback(show, REST_MS);

  /**
   * Closes the preview.
   */
  const close = (): void => {
    showSoon.cancel();
    rows()
      .find((row) => row.dataset.entry === current)
      ?.focus({ preventScroll: true });
    show(null);
  };

  /**
   * Shows the row that was clicked. A press of Enter arrives as a click with no count, and it follows
   * the link, as does a click on the row that is already shown.
   * @param event - The click.
   * @param path - The row's entry.
   */
  const press = (event: MouseEvent<HTMLAnchorElement>, path: string): void => {
    showSoon.cancel();
    const follows = event.detail === 0 || hasModifier(event) || path === current;
    if (!on || follows || !window.matchMedia(ROOM).matches) {
      return;
    }
    event.preventDefault();
    // Safari does not focus a link that is clicked, and the arrow keys go on from the focused row.
    event.currentTarget.focus({ preventScroll: true });
    show(path);
  };

  /**
   * Moves through the rows, or closes the preview. Keys in the filters above the rows are left alone.
   * @param event - The key press.
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const target = event.target as HTMLElement;
    const row = target.closest<HTMLElement>(ROW);
    if (hasModifier(event) || event.defaultPrevented) {
      return;
    }
    if (event.key === "Escape" && open && (row || target.closest("[data-preview]"))) {
      close();
      return;
    }
    const all = rows();
    const next = row && rowForKey(event.key, all.indexOf(row), all.length);
    if (next === null || !all[next]) {
      return;
    }
    event.preventDefault();
    all[next].focus();
    if (on && all[next] !== row && window.matchMedia(ROOM).matches) {
      showSoon(all[next].dataset.entry ?? null);
    }
  };

  return { current, busy: current !== chosen, area, press, onKeyDown, close };
};
