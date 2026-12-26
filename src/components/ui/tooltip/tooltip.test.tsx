// @vitest-environment happy-dom
/**
 * @file Tests for when a tooltip shows and goes away. Where it is placed is worked out in
 * `position.ts` and tested there.
 */

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderElement } from "@/test/render-element";

import { Tooltip } from "./tooltip";

/**
 * Draws a button with a tooltip.
 * @returns The button, a way to read the tooltip and the way to take it all away.
 */
const renderTooltip = async () => {
  const { container, unmount } = await renderElement(
    <Tooltip label="Tip">
      <button>Go</button>
    </Tooltip>,
  );
  const button = container.querySelector("button")!;
  /**
   * Reads the tooltip, which is drawn into the page body.
   * @returns What it says, or null when it is not shown.
   */
  const tip = (): string | null =>
    document.body.querySelector('[aria-hidden="true"]')?.textContent ?? null;
  return { button, tip, unmount };
};

/**
 * Moves the pointer onto or off the button. React works out entering and leaving from these events.
 * @param button - The button.
 * @param type - `pointerover` to enter, `pointerout` to leave.
 * @param pointerType - The kind of pointer.
 * @returns Resolves once React has finished.
 */
const point = (button: Element, type: "pointerover" | "pointerout", pointerType = "mouse") =>
  act(
    async () => void button.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType })),
  );

/**
 * Lets time pass.
 * @param ms - How long.
 * @returns Resolves once everything waiting for that time has run.
 */
const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Tooltip", () => {
  it("shows once the pointer has rested, and goes when it leaves", async () => {
    const { button, tip, unmount } = await renderTooltip();
    await point(button, "pointerover");
    await pass(249);
    expect(tip()).toBeNull();
    await pass(1);
    expect(tip()).toBe("Tip");
    await point(button, "pointerout");
    expect(tip()).toBeNull();
    await unmount();
  });

  it("does not show when the pointer leaves first, or for a touch", async () => {
    const { button, tip, unmount } = await renderTooltip();
    await point(button, "pointerover");
    await point(button, "pointerout");
    await point(button, "pointerover", "touch");
    await pass(1000);
    expect(tip()).toBeNull();
    await unmount();
  });

  // A scroll of a box inside the page does not bubble, so it is sent from the button itself. A
  // resize is only ever sent to the window.
  it.each([
    [
      "Escape",
      "button",
      () => new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    ],
    ["a scroll", "button", () => new Event("scroll")],
    ["a resize", "window", () => new Event("resize")],
  ])("goes away on %s", async (_name, from, event) => {
    const { button, tip, unmount } = await renderTooltip();
    await point(button, "pointerover");
    await pass(250);
    await act(async () => void (from === "window" ? window : button).dispatchEvent(event()));
    expect(tip()).toBeNull();
    await unmount();
  });
});
