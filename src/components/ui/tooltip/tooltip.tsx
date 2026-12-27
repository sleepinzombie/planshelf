/**
 * @file A small label that appears beside something when the pointer rests on it or the keyboard
 * focuses it. It is drawn into the page body and placed against the window, so a box that clips or
 * scrolls around the trigger, such as the sidebar, cannot cut it off.
 *
 * A tooltip only adds to what is already there. The trigger must have its own name, such as visible
 * text or an `aria-label`, so the tooltip is hidden from screen readers and nobody hears it twice.
 * It goes away on Escape, on a click, on scrolling and when the pointer or focus leaves. It never shows for a
 * touch, where a tap would leave it stuck, and it needs a script, so without one it is not shown.
 */

"use client";

import { useEventListener, useHotkey, useTimeout } from "@altalyst/hookify";
import {
  useCallback,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { ALIGN, shiftInside, tooltipPoint, type Side } from "./position";

/** How long the pointer must rest on the trigger before the tooltip shows, in milliseconds. */
const HOVER_DELAY = 250;

/** Where the tooltip is and what it says. */
type Shown = { left: number; top: number };

/**
 * Puts the drawn tooltip at its point, then moves it back if that left part of it outside the
 * window. It can only be measured once it is drawn. The position is set from script after the page
 * is up, which the Content Security Policy allows: it only blocks a style attribute in the markup
 * the server sends.
 * @param tooltip - The tooltip, or null once it is gone.
 * @param shown - The point it is placed at.
 */
const place = (tooltip: HTMLElement | null, shown: Shown): void => {
  if (!tooltip) {
    return;
  }
  tooltip.style.left = `${shown.left}px`;
  tooltip.style.top = `${shown.top}px`;
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const shift = shiftInside(tooltip.getBoundingClientRect(), { width, height });
  tooltip.style.left = `${shown.left + shift.x}px`;
  tooltip.style.top = `${shown.top + shift.y}px`;
};

/**
 * Renders the trigger with a tooltip.
 * @param props - The component's props.
 * @param props.label - What the tooltip says.
 * @param props.side - Which side of the trigger it appears on. Right by default.
 * @param props.disabled - Whether to show no tooltip, such as when the trigger's label is already
 * visible beside it.
 * @param props.children - The one element it describes, which keeps its own layout.
 * @returns The trigger, and the tooltip while it is shown.
 * @example
 * <Tooltip label="Back to top" side="left"><button aria-label="Back to top">...</button></Tooltip>
 */
export const Tooltip = ({
  label,
  side = "right",
  disabled = false,
  children,
}: {
  label: string;
  side?: Side;
  disabled?: boolean;
  children: ReactNode;
}): ReactElement => {
  const wrapper = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  const show = useCallback((): void => {
    const trigger = wrapper.current?.firstElementChild;
    if (trigger) {
      setShown(tooltipPoint(trigger.getBoundingClientRect(), side));
    }
  }, [side]);

  // Started when the pointer comes to rest on the trigger, not as soon as the tooltip is there.
  const hover = useTimeout(show, HOVER_DELAY, { autoStart: false });

  const hide = useCallback((): void => {
    hover.cancel();
    setShown(null);
  }, [hover]);

  // While it is shown it goes away on Escape, which is left to whatever else listens for it. It is
  // placed against the window, so a scroll would leave it behind. The window is only named while
  // it is shown, which is never on the server.
  const onWindow = shown ? window : null;
  useHotkey("escape", hide, {
    enabled: shown !== null,
    enableOnFormTags: true,
    preventDefault: false,
  });
  useEventListener("scroll", hide, onWindow, { capture: true, passive: true });
  useEventListener("resize", hide, onWindow);

  return (
    <span
      ref={wrapper}
      className="contents"
      onPointerEnter={(event: PointerEvent) => {
        if (!disabled && event.pointerType === "mouse") {
          hover.start();
        }
      }}
      onPointerLeave={hide}
      onClick={hide}
      onFocus={(event: FocusEvent) => {
        // Focus that came from a mouse click is not a reason to show it.
        if (!disabled && event.target.matches(":focus-visible")) {
          show();
        }
      }}
      onBlur={hide}
    >
      {children}
      {shown &&
        !disabled &&
        createPortal(
          <div
            ref={(tooltip) => place(tooltip, shown)}
            aria-hidden="true"
            className={`pointer-events-none fixed z-[60] rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-foreground shadow-float ${ALIGN[side]}`}
          >
            {label}
          </div>,
          document.body,
        )}
    </span>
  );
};
