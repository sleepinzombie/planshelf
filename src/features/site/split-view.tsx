/**
 * @file The two sides of the opening window, with a line between them that can be dragged. The
 * position is a custom property set from the script, because the Content Security Policy blocks
 * inline styles in the markup the server sends. Without a script the sides are equal and there is
 * no handle. On a narrow screen the sides stack and there is none either.
 */

"use client";

import { useHydrated } from "@altalyst/hookify";
import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";

import { SPLIT, limitSplit, splitForKey } from "./split";

/**
 * Renders the two sides and the handle.
 * @param props - The component's props.
 * @param props.left - The raw side.
 * @param props.right - The rendered side.
 * @returns The sides.
 * @example
 * <SplitView left={<Raw />} right={<Rendered />} />
 */
export const SplitView = ({ left, right }: { left: ReactNode; right: ReactNode }): ReactElement => {
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [split, setSplit] = useState<number>(SPLIT.start);
  const hydrated = useHydrated();

  /**
   * Moves the line.
   * @param percent - Where to.
   */
  const move = (percent: number): void => {
    const next = limitSplit(percent);
    setSplit(next);
    box.current?.style.setProperty("--split", `${next}%`);
  };

  /**
   * Starts a drag. The pointer is captured, so the line follows it anywhere.
   * @param event - The press.
   */
  const start = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
  };

  /**
   * Follows the pointer during a drag.
   * @param event - The movement.
   */
  const follow = (event: PointerEvent<HTMLDivElement>): void => {
    const rect = box.current?.getBoundingClientRect();
    if (dragging.current && rect?.width) {
      move(((event.clientX - rect.left) / rect.width) * 100);
    }
  };

  /** Ends a drag, however it ends. */
  const end = (): void => {
    dragging.current = false;
  };

  /**
   * Moves the line for a key.
   * @param event - The key press.
   */
  const press = (event: KeyboardEvent<HTMLDivElement>): void => {
    const next = splitForKey(event.key, split);
    if (next !== null) {
      event.preventDefault();
      move(next);
    }
  };

  return (
    <div
      ref={box}
      className="relative grid grid-cols-1 lg:h-[31rem] lg:grid-cols-[var(--split,50%)_minmax(0,1fr)]"
    >
      <div className="min-w-0 overflow-hidden">{left}</div>
      <div className="min-w-0 overflow-hidden border-white/10 max-lg:border-t">{right}</div>
      <div
        aria-hidden="true"
        className="site-seam absolute inset-y-0 left-(--split,50%) -ml-px w-0.5 max-lg:hidden"
      />
      {hydrated && (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Compare the Markdown with the page"
          aria-valuenow={split}
          aria-valuemin={SPLIT.min}
          aria-valuemax={SPLIT.max}
          aria-valuetext={`Markdown takes ${split} percent`}
          onPointerDown={start}
          onPointerMove={follow}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
          onDoubleClick={() => move(SPLIT.start)}
          onKeyDown={press}
          className="absolute top-1/2 left-(--split,50%) z-10 -mt-5 -ml-5 grid size-10 cursor-col-resize touch-none place-items-center rounded-full bg-white text-sm font-semibold text-black shadow-float ring-8 ring-white/10 select-none max-lg:hidden"
        >
          <span aria-hidden="true">‹›</span>
        </div>
      )}
    </div>
  );
};
