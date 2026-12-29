/**
 * @file The line between a document's text, or the list, and the panel beside it, which can be moved to
 * give either more room. It is dragged with a pointer or moved with the arrow keys, and a double click
 * or Enter goes back to the usual width. It needs a script, so without one it is not shown.
 */

"use client";

import { useHydrated } from "@altalyst/hookify";
import {
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
} from "react";

import { PANEL_MAX, PANEL_MIN, PANEL_WIDTH, limitPanelWidth } from "@/lib/preferences/panel";

import { usePanelWidth } from "./panel-width";

/** How far one press of an arrow key moves the line, in pixels. */
const STEP = 16;

/** A drag that is going on: where it started, how wide the panel was then and is now. */
type Drag = { from: number; before: number; now: number };

/**
 * Listens for the window changing size.
 * @param notify - Called when it does.
 * @returns A function that stops listening.
 */
const onWindowResize = (notify: () => void): (() => void) => {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
};

/**
 * Works out the width a key asks for. The panel is on the right, so moving the line left widens it.
 * @param key - The key that was pressed.
 * @param shown - The width the panel has now.
 * @returns The width before the limits, or null for a key that does nothing here.
 */
const widthForKey = (key: string, shown: number): number | null => {
  switch (key) {
    case "ArrowLeft":
      return shown + STEP;
    case "ArrowRight":
      return shown - STEP;
    case "Home":
      return PANEL_MIN;
    case "End":
      return PANEL_MAX;
    case "Enter":
      return PANEL_WIDTH;
    default:
      return null;
  }
};

/**
 * Renders the line.
 * @returns The line, or nothing before a script runs.
 * @example
 * <PanelHandle />
 */
export const PanelHandle = (): ReactElement | null => {
  const { width, resize, save } = usePanelWidth();
  const windowWidth = useSyncExternalStore(
    onWindowResize,
    () => window.innerWidth,
    () => Infinity,
  );
  const drag = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);
  const shown = limitPanelWidth(width, windowWidth);

  /**
   * Starts a drag. The pointer is captured, so the line keeps following it anywhere in the window,
   * and the browser's own answer to the press is stopped, which would select the text around it.
   * @param event - The press.
   */
  const start = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    // Focus lets the arrow keys fine tune the line. The option, which TypeScript does not know yet,
    // keeps the mark of keyboard focus away. The line is as tall as the page, so focus would scroll it.
    event.currentTarget.focus({ focusVisible: false, preventScroll: true } as FocusOptions);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { from: event.clientX, before: shown, now: shown };
    setDragging(true);
  };

  /**
   * Moves the line with the pointer.
   * @param event - The movement.
   */
  const move = (event: PointerEvent<HTMLDivElement>): void => {
    if (drag.current) {
      const { from, before } = drag.current;
      drag.current.now = limitPanelWidth(before + from - event.clientX, windowWidth);
      resize(drag.current.now);
    }
  };

  /**
   * Ends a drag, however it ends, and remembers the width when it changed. A release is followed by
   * losing the capture, at once in some browsers and with the next movement in others, so both end
   * it and the second finds nothing to do.
   */
  const end = (): void => {
    if (drag.current && drag.current.now !== drag.current.before) {
      save(drag.current.now);
    }
    drag.current = null;
    setDragging(false);
  };

  /**
   * Moves the line for a key.
   * @param event - The key press.
   */
  const press = (event: KeyboardEvent<HTMLDivElement>): void => {
    const next = widthForKey(event.key, shown);
    if (next !== null) {
      event.preventDefault();
      save(limitPanelWidth(next, windowWidth));
    }
  };

  if (!useHydrated()) {
    return null;
  }
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Resize the panel"
      title="Drag to resize, double-click to reset"
      aria-valuenow={shown}
      aria-valuemin={PANEL_MIN}
      aria-valuemax={limitPanelWidth(PANEL_MAX, windowWidth)}
      aria-valuetext={`${shown} pixels wide`}
      data-dragging={dragging || undefined}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onDoubleClick={() => save(PANEL_WIDTH)}
      onKeyDown={press}
      className="group/handle absolute inset-y-0 scroll-mt-14 -left-1.5 z-10 hidden w-3 cursor-col-resize touch-none outline-none! select-none xl:block"
    >
      <span className="absolute inset-y-0 left-[5px] w-0.5 bg-accent opacity-0 transition-opacity group-hover/handle:opacity-60 group-focus-visible/handle:opacity-100 group-data-dragging/handle:opacity-100" />
      <span className="sticky top-[50vh] mx-auto block h-8 w-1 rounded-full bg-muted/40 transition-colors group-hover/handle:bg-accent group-focus-visible/handle:bg-accent group-data-dragging/handle:bg-accent" />
    </div>
  );
};
