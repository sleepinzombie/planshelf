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

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { ALIGN, tooltipPoint, type Side } from "@/lib/tooltip-position";

/** How long the pointer must rest on the trigger before the tooltip shows, in milliseconds. */
const HOVER_DELAY = 250;

/** Where the tooltip is and what it says. */
type Shown = { left: number; top: number };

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
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [shown, setShown] = useState<Shown | null>(null);

  const hide = useCallback((): void => {
    clearTimeout(timer.current);
    setShown(null);
  }, []);

  const show = useCallback((): void => {
    const trigger = wrapper.current?.firstElementChild;
    if (trigger) {
      setShown(tooltipPoint(trigger.getBoundingClientRect(), side));
    }
  }, [side]);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!shown) {
      return undefined;
    }
    /**
     * Hides the tooltip on Escape.
     * @param event - The key press.
     */
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        hide();
      }
    };
    document.addEventListener("keydown", onKey);
    // The tooltip is placed against the window, so it would be left behind by a scroll.
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
    };
  }, [shown, hide]);

  return (
    <span
      ref={wrapper}
      className="contents"
      onPointerEnter={(event: PointerEvent) => {
        if (!disabled && event.pointerType === "mouse") {
          clearTimeout(timer.current);
          timer.current = setTimeout(show, HOVER_DELAY);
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
            aria-hidden="true"
            className={`pointer-events-none fixed z-[60] rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-foreground shadow-card ${ALIGN[side]}`}
            // Set from script after the page is up, which the Content Security Policy allows. It
            // only blocks a style attribute in the markup the server sends.
            style={{ left: shown.left, top: shown.top }}
          >
            {label}
          </div>,
          document.body,
        )}
    </span>
  );
};
